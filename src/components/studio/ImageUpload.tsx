'use client'

import { useState, useRef, useCallback } from 'react'
import { toast } from 'sonner'
import { ImageIcon, Upload, X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  /** Current image URL (from DB) */
  value: string
  /** Called when a new image is uploaded successfully */
  onChange: (url: string) => void
  /** Called to remove the image */
  onRemove: () => void
  /** Aspect ratio class, e.g. 'aspect-square' or 'aspect-video' */
  aspectClass?: string
  /** Size variant */
  size?: 'sm' | 'md' | 'lg'
  /** Label shown on hover */
  label?: string
  /** Disabled state */
  disabled?: boolean
}

export default function ImageUpload({
  value,
  onChange,
  onRemove,
  aspectClass = 'aspect-square',
  size = 'md',
  label = 'Ajouter une image',
  disabled = false,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const sizeClasses = {
    sm: 'w-16 h-16 rounded-lg',
    md: 'w-24 h-24 rounded-xl',
    lg: 'w-full rounded-xl',
  }

  const uploadFile = useCallback(async (file: File) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      toast.error('Type invalide. Utilisez JPG, PNG, GIF ou WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image trop volumineuse (max 5 Mo).')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error || "Échec de l'upload")
        return
      }
      const data = await res.json()
      onChange(data.url)
      toast.success('Image ajoutée')
    } catch {
      toast.error("Erreur réseau lors de l'upload")
    } finally {
      setUploading(false)
    }
  }, [onChange])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadFile(file)
    // Reset input so the same file can be re-selected
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) uploadFile(file)
  }

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (value) {
      // Delete from server
      try { await fetch(`/api/upload?url=${encodeURIComponent(value)}`, { method: 'DELETE' }) } catch { /* ignore */ }
    }
    onRemove()
    toast.success('Image supprimée')
  }

  return (
    <div className={cn('relative group', size === 'lg' ? 'w-full' : 'inline-block')}>
      {/* Upload zone */}
      <div
        className={cn(
          'relative overflow-hidden cursor-pointer transition-all duration-200',
          sizeClasses[size],
          size === 'lg' && aspectClass,
          !value && 'border-2 border-dashed border-border hover:border-primary/50',
          dragOver && 'border-primary bg-primary/5',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
        onClick={() => !disabled && !value && inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); if (!disabled) setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={e => { e.preventDefault(); if (!disabled) handleDrop(e) }}
      >
        {/* Existing image */}
        {value ? (
          <>
            <img
              src={value}
              alt=""
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
            {/* Overlay on hover */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
              {!disabled && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                    title="Changer l'image"
                  >
                    <Upload className="size-4" />
                  </button>
                  <button
                    onClick={handleRemove}
                    className="p-1.5 rounded-lg bg-red-500/30 hover:bg-red-500/50 text-white transition-colors"
                    title="Supprimer l'image"
                  >
                    <X className="size-4" />
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          /* Empty placeholder */
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
            {uploading ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <>
                <ImageIcon className={size === 'lg' ? 'size-8' : 'size-5'} />
                {size === 'lg' && (
                  <span className="text-xs">{label}</span>
                )}
              </>
            )}
          </div>
        )}

        {/* Uploading overlay */}
        {uploading && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Loader2 className="size-6 animate-spin text-primary" />
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleFileChange}
        disabled={disabled || uploading}
      />
    </div>
  )
}