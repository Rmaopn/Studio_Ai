'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Sparkles,
  Building2,
  Trees,
  Merge,
  Home,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useStudioStore } from '@/lib/store'
import type { Location } from '@/lib/store'
import ImageUpload from '@/components/studio/ImageUpload'

const LOCATION_TYPES = ['Intérieur', 'Extérieur', 'Mixte'] as const

const TYPE_COLORS: Record<string, string> = {
  'Intérieur': 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  'Extérieur': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  'Mixte': 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  'Intérieur': <Building2 className="size-3.5" />,
  'Extérieur': <Trees className="size-3.5" />,
  'Mixte': <Merge className="size-3.5" />,
}

const EMPTY_LOCATION = {
  name: '',
  type: 'Intérieur',
  description: '',
  atmosphere: '',
  lighting: '',
  props: '',
  basePrompt: '',
  image: '',
}

export default function LocationsPanel() {
  const activeProjectId = useStudioStore((s) => s.activeProjectId)
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingLocation, setEditingLocation] = useState<Location | null>(null)
  const [formData, setFormData] = useState(EMPTY_LOCATION)
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)

  const fetchLocations = useCallback(async () => {
    if (!activeProjectId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/locations?projectId=${activeProjectId}`)
      if (!res.ok) throw new Error('Erreur de chargement')
      const data = await res.json()
      setLocations(data)
    } catch {
      toast.error('Impossible de charger les lieux')
    } finally {
      setLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    fetchLocations()
  }, [fetchLocations])

  const filteredLocations = locations.filter((loc) => {
    if (typeFilter === 'all') return true
    return loc.type === typeFilter
  })

  const openCreate = () => {
    setEditingLocation(null)
    setFormData(EMPTY_LOCATION)
    setDialogOpen(true)
  }

  const openEdit = (loc: Location) => {
    setEditingLocation(loc)
    setFormData({
      name: loc.name,
      type: loc.type,
      description: loc.description,
      atmosphere: loc.atmosphere,
      lighting: loc.lighting,
      props: loc.props,
      basePrompt: loc.basePrompt,
      image: loc.image,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!activeProjectId || !formData.name.trim()) {
      toast.error('Le nom est requis')
      return
    }
    setSaving(true)
    try {
      const url = editingLocation
        ? `/api/locations/${editingLocation.id}`
        : '/api/locations'
      const method = editingLocation ? 'PUT' : 'POST'
      const body = {
        ...formData,
        projectId: activeProjectId,
      }
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Erreur de sauvegarde')
      toast.success(editingLocation ? 'Lieu mis à jour' : 'Lieu créé')
      setDialogOpen(false)
      fetchLocations()
    } catch {
      toast.error("Impossible de sauvegarder le lieu")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/locations/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erreur de suppression')
      toast.success('Lieu supprimé')
      fetchLocations()
    } catch {
      toast.error('Impossible de supprimer le lieu')
    }
  }

  const handleGenerate = async () => {
    if (!formData.name.trim()) {
      toast.error('Le nom est requis pour la génération')
      return
    }
    setGenerating(true)
    try {
      const res = await fetch('/api/mistral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Génère une description détaillée de lieu de cinéma pour un décor nommé "${formData.name}" de type "${formData.type}". 
Format de réponse JSON avec les clés: description, atmosphere, lighting, props, basePrompt.
- description: description physique détaillée du lieu
- atmosphere: ambiance et mood du lieu
- lighting: éclairage recommandé
- props: liste des éléments de décor présents
- basePrompt: prompt en anglais pour génération d'image IA
Réponds uniquement avec le JSON, sans markdown ni backticks.`,
        }),
      })
      if (!res.ok) throw new Error('Erreur de génération')
      const data = await res.json()
      const content = typeof data === 'string' ? data : data.content || data.text || JSON.stringify(data)
      try {
        const parsed = JSON.parse(content.replace(/```json?\n?/g, '').replace(/```/g, '').trim())
        setFormData((prev) => ({
          ...prev,
          description: parsed.description || prev.description,
          atmosphere: parsed.atmosphere || prev.atmosphere,
          lighting: parsed.lighting || prev.lighting,
          props: parsed.props || prev.props,
          basePrompt: parsed.basePrompt || prev.basePrompt,
        }))
        toast.success('Description générée par Mistral')
      } catch {
        toast.error('La réponse IA n\'est pas au format attendu')
      }
    } catch {
      toast.error('Impossible de générer avec Mistral')
    } finally {
      setGenerating(false)
    }
  }

  if (!activeProjectId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Home className="size-12 text-muted-foreground/40 mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          Sélectionnez un projet
        </p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Choisissez un projet pour gérer ses lieux de tournage
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <MapPin className="size-6 text-primary" />
            Lieux
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Gérez les lieux de tournage de votre projet
          </p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="size-4 mr-1" />
          Nouveau Lieu
        </Button>
      </div>

      {/* Type Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: 'all', label: 'Tous', icon: <MapPin className="size-3.5" /> },
          ...LOCATION_TYPES.map((t) => ({
            value: t,
            label: t,
            icon: TYPE_ICONS[t],
          })),
        ].map((filter) => (
          <Button
            key={filter.value}
            variant={typeFilter === filter.value ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTypeFilter(filter.value)}
            className="gap-1.5"
          >
            {filter.icon}
            {filter.label}
          </Button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Grid */}
      {!loading && filteredLocations.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <MapPin className="size-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Aucun lieu trouvé</p>
          <Button variant="outline" size="sm" onClick={openCreate} className="mt-3">
            <Plus className="size-4 mr-1" />
            Créer un lieu
          </Button>
        </div>
      )}

      {!loading && filteredLocations.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLocations.map((loc) => (
            <Card
              key={loc.id}
              className="group cursor-pointer hover:shadow-md transition-shadow p-0 overflow-hidden"
              onClick={() => openEdit(loc)}
            >
              {/* Image area */}
              <div className="relative">
                <ImageUpload
                  value={loc.image || ''}
                  onChange={(url) => {
                    fetch(`/api/locations/${loc.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...loc, image: url }) }).then(() => fetchLocations()).catch(() => toast.error('Erreur sauvegarde image'))
                  }}
                  onRemove={() => {
                    fetch(`/api/locations/${loc.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...loc, image: '' }) }).then(() => fetchLocations()).catch(() => toast.error('Erreur suppression image'))
                  }}
                  size="lg"
                  aspectClass="aspect-video"
                  label="Ajouter une photo du lieu"
                />
              </div>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-base leading-tight line-clamp-1">
                    {loc.name}
                  </h3>
                  <Badge
                    variant="secondary"
                    className={TYPE_COLORS[loc.type] || ''}
                  >
                    <span className="flex items-center gap-1">
                      {TYPE_ICONS[loc.type]}
                      {loc.type}
                    </span>
                  </Badge>
                </div>

                {loc.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {loc.description}
                  </p>
                )}

                {loc.atmosphere && (
                  <div className="flex items-start gap-2 text-xs text-muted-foreground/80">
                    <Sparkles className="size-3.5 mt-0.5 shrink-0" />
                    <span className="line-clamp-1">{loc.atmosphere}</span>
                  </div>
                )}

                <div className="flex items-center gap-1 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={(e) => {
                      e.stopPropagation()
                      openEdit(loc)
                    }}
                  >
                    <Pencil className="size-3 mr-1" />
                    Modifier
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(loc.id)
                    }}
                  >
                    <Trash2 className="size-3 mr-1" />
                    Supprimer
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingLocation ? 'Modifier le lieu' : 'Nouveau lieu'}
            </DialogTitle>
            <DialogDescription>
              {editingLocation
                ? 'Modifiez les détails du lieu de tournage'
                : 'Remplissez les informations pour créer un nouveau lieu'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Image upload */}
            <div className="space-y-2">
              <Label>Photo du lieu</Label>
              <ImageUpload
                value={formData.image}
                onChange={(url) => setFormData((p) => ({ ...p, image: url }))}
                onRemove={() => setFormData((p) => ({ ...p, image: '' }))}
                size="lg"
                aspectClass="aspect-video"
                label="Ajouter une photo du lieu"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="loc-name">Nom *</Label>
                <Input
                  id="loc-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Nom du lieu"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loc-type">Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, type: v }))
                  }
                >
                  <SelectTrigger id="loc-type" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATION_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        <span className="flex items-center gap-1.5">
                          {TYPE_ICONS[t]}
                          {t}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="loc-description">Description</Label>
              <Textarea
                id="loc-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Description physique du lieu..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="loc-atmosphere">Atmosphère</Label>
              <Textarea
                id="loc-atmosphere"
                value={formData.atmosphere}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, atmosphere: e.target.value }))
                }
                placeholder="Ambiance et mood du lieu..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="loc-lighting">Éclairage</Label>
                <Input
                  id="loc-lighting"
                  value={formData.lighting}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, lighting: e.target.value }))
                  }
                  placeholder="Type d'éclairage"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loc-props">Props / Décors</Label>
                <Input
                  id="loc-props"
                  value={formData.props}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, props: e.target.value }))
                  }
                  placeholder="Éléments de décor"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="loc-prompt">Base Prompt (IA)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="gap-1.5"
                >
                  {generating ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="size-3.5" />
                  )}
                  Générer (Mistral)
                </Button>
              </div>
              <Textarea
                id="loc-prompt"
                value={formData.basePrompt}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, basePrompt: e.target.value }))
                }
                placeholder="Prompt for AI image generation..."
                rows={3}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="size-4 mr-1 animate-spin" />}
              {editingLocation ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}