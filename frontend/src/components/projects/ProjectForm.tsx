"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ROOM_TYPE_LABELS, type RoomType } from "@/types/project"

const schema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().optional(),
  room_type: z.enum([
    "living_room", "bedroom", "kitchen", "bathroom",
    "office", "dining_room", "hallway", "other",
  ] as const),
})

export type ProjectFormData = z.infer<typeof schema>

interface ProjectFormProps {
  defaultValues?: Partial<ProjectFormData>
  onSubmit: (data: ProjectFormData) => Promise<void>
  submitLabel?: string
  isLoading?: boolean
}

export function ProjectForm({
  defaultValues,
  onSubmit,
  submitLabel = "Create Project",
  isLoading,
}: ProjectFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      room_type: "other",
      ...defaultValues,
    },
  })

  const busy = isSubmitting || isLoading

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="name">Project Name *</Label>
        <Input
          id="name"
          placeholder="e.g. Living Room Redesign"
          {...register("name")}
        />
        {errors.name && (
          <p className="text-xs text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Input
          id="description"
          placeholder="Brief description (optional)"
          {...register("description")}
        />
      </div>

      <div className="space-y-2">
        <Label>Room Type *</Label>
        <Select
          value={watch("room_type")}
          onValueChange={(v) => setValue("room_type", v as RoomType)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select room type" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ROOM_TYPE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.room_type && (
          <p className="text-xs text-destructive">{errors.room_type.message}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={busy}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  )
}
