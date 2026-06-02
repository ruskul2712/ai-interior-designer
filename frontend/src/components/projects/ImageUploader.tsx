"use client"

import { useCallback, useState } from "react"
import Image from "next/image"
import { useDropzone } from "react-dropzone"
import { ImagePlus, Loader2, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useDeleteImage, useUploadImage } from "@/lib/hooks/useProjects"
import type { ProjectImage } from "@/types/project"

interface ImageUploaderProps {
  projectId: string
  images: ProjectImage[]
  maxImages?: number
}

export function ImageUploader({ projectId, images, maxImages = 10 }: ImageUploaderProps) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const { mutateAsync: upload, isPending: isUploading } = useUploadImage(projectId)
  const { mutate: deleteImg, isPending: isDeleting } = useDeleteImage(projectId)

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (images.length + acceptedFiles.length > maxImages) {
        toast.error(`Maximum ${maxImages} images per project`)
        return
      }
      for (const file of acceptedFiles) {
        setUploadProgress(0)
        try {
          await upload({
            file,
            onProgress: setUploadProgress,
          })
        } finally {
          setUploadProgress(null)
        }
      }
    },
    [upload, images.length, maxImages]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/jpeg": [], "image/png": [], "image/webp": [] },
    maxSize: 20 * 1024 * 1024,
    disabled: isUploading || images.length >= maxImages,
    onDropRejected: (rejections) => {
      const err = rejections[0]?.errors[0]
      if (err?.code === "file-too-large") toast.error("File too large. Max 20MB.")
      else toast.error(err?.message || "Invalid file")
    },
  })

  return (
    <div className="space-y-4">
      {/* Upload zone */}
      {images.length < maxImages && (
        <div
          {...getRootProps()}
          className={`
            relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors cursor-pointer
            ${isDragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50"}
            ${isUploading ? "opacity-50 cursor-not-allowed" : ""}
          `}
        >
          <input {...getInputProps()} />
          <ImagePlus className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium">
            {isDragActive ? "Drop image here" : "Drag & drop or click to upload"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            JPEG, PNG, WebP — max 20MB
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {images.length}/{maxImages} photos uploaded
          </p>

          {isUploading && uploadProgress !== null && (
            <div className="mt-4 w-full max-w-xs">
              <Progress value={uploadProgress} className="h-1.5" />
              <p className="mt-1 text-xs text-center text-muted-foreground">
                Uploading… {uploadProgress}%
              </p>
            </div>
          )}
        </div>
      )}

      {/* Image grid */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {images.map((image) => (
            <div key={image.id} className="group relative aspect-square rounded-lg overflow-hidden border bg-muted">
              <Image
                src={image.url}
                alt={image.original_filename || "Room photo"}
                fill
                className="object-cover"
                sizes="200px"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
              <button
                onClick={() => deleteImg(image.id)}
                disabled={isDeleting}
                className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
