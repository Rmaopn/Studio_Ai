'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Box,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Package,
  Swords,
  Car,
  FileText,
  Shirt,
  Cpu,
  Utensils,
  MoreHorizontal,
} from 'lucide-react'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useStudioStore } from '@/lib/store'
import type { Prop } from '@/lib/store'
import ImageUpload from '@/components/studio/ImageUpload'
import { Card } from '@/components/ui/card'

const PROP_CATEGORIES = [
  'Arme',
  'Véhicule',
  'Document',
  'Vêtement',
  'Tech',
  'Nourriture',
  'Autre',
] as const

const PROP_STATUSES = ['available', 'in-use', 'damaged', 'destroyed'] as const

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Arme: <Swords className="size-3.5" />,
  Véhicule: <Car className="size-3.5" />,
  Document: <FileText className="size-3.5" />,
  Vêtement: <Shirt className="size-3.5" />,
  Tech: <Cpu className="size-3.5" />,
  Nourriture: <Utensils className="size-3.5" />,
  Autre: <Box className="size-3.5" />,
}

const STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  available: {
    label: 'Disponible',
    className: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
  },
  'in-use': {
    label: 'En usage',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  damaged: {
    label: 'Endommagé',
    className: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  },
  destroyed: {
    label: 'Détruit',
    className: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
  },
}

const EMPTY_PROP = {
  name: '',
  category: 'Autre',
  description: '',
  appearance: '',
  owner: '',
  status: 'available',
  basePrompt: '',
  image: '',
}

export default function PropsPanel() {
  const activeProjectId = useStudioStore((s) => s.activeProjectId)
  const [props, setProps] = useState<Prop[]>([])
  const [loading, setLoading] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProp, setEditingProp] = useState<Prop | null>(null)
  const [formData, setFormData] = useState(EMPTY_PROP)
  const [saving, setSaving] = useState(false)

  const fetchProps = useCallback(async () => {
    if (!activeProjectId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/props?projectId=${activeProjectId}`)
      if (!res.ok) throw new Error('Erreur de chargement')
      const data = await res.json()
      setProps(data)
    } catch {
      toast.error('Impossible de charger les props')
    } finally {
      setLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    fetchProps()
  }, [fetchProps])

  const filteredProps = props.filter((p) => {
    if (categoryFilter === 'all') return true
    return p.category === categoryFilter
  })

  const openCreate = () => {
    setEditingProp(null)
    setFormData(EMPTY_PROP)
    setDialogOpen(true)
  }

  const openEdit = (prop: Prop) => {
    setEditingProp(prop)
    setFormData({
      name: prop.name,
      category: prop.category,
      description: prop.description,
      appearance: prop.appearance,
      owner: prop.owner,
      status: prop.status,
      basePrompt: prop.basePrompt,
      image: prop.image,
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
      const url = editingProp
        ? `/api/props/${editingProp.id}`
        : '/api/props'
      const method = editingProp ? 'PUT' : 'POST'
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
      toast.success(editingProp ? 'Prop mis à jour' : 'Prop créé')
      setDialogOpen(false)
      fetchProps()
    } catch {
      toast.error('Impossible de sauvegarder le prop')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/props/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erreur de suppression')
      toast.success('Prop supprimé')
      fetchProps()
    } catch {
      toast.error('Impossible de supprimer le prop')
    }
  }

  if (!activeProjectId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Package className="size-12 text-muted-foreground/40 mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          Sélectionnez un projet
        </p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Choisissez un projet pour gérer ses props et accessoires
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
            <Package className="size-6 text-primary" />
            Props &amp; Accessoires
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Gérez les objets et accessoires de votre production
          </p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="size-4 mr-1" />
          Nouveau Prop
        </Button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={categoryFilter === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setCategoryFilter('all')}
          className="gap-1.5"
        >
          <Package className="size-3.5" />
          Tous
        </Button>
        {PROP_CATEGORIES.map((cat) => (
          <Button
            key={cat}
            variant={categoryFilter === cat ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCategoryFilter(cat)}
            className="gap-1.5"
          >
            {CATEGORY_ICONS[cat]}
            {cat}
          </Button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredProps.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="size-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Aucun prop trouvé</p>
          <Button variant="outline" size="sm" onClick={openCreate} className="mt-3">
            <Plus className="size-4 mr-1" />
            Créer un prop
          </Button>
        </div>
      )}

      {/* Card Grid */}
      {!loading && filteredProps.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProps.map((prop) => {
            const statusCfg = STATUS_CONFIG[prop.status] || STATUS_CONFIG.available
            return (
              <Card
                key={prop.id}
                className="group cursor-pointer hover:shadow-md transition-shadow p-0 overflow-hidden"
                onClick={() => openEdit(prop)}
              >
                {/* Image */}
                <div className="relative">
                  <ImageUpload
                    value={prop.image || ''}
                    onChange={(url) => {
                      fetch(`/api/props/${prop.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...prop, image: url }) }).then(() => fetchProps()).catch(() => toast.error('Erreur sauvegarde image'))
                    }}
                    onRemove={() => {
                      fetch(`/api/props/${prop.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...prop, image: '' }) }).then(() => fetchProps()).catch(() => toast.error('Erreur suppression image'))
                    }}
                    size="lg"
                    aspectClass="aspect-video"
                    label="Ajouter une photo du prop"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-base leading-tight line-clamp-1">{prop.name}</h3>
                    <Badge variant="secondary" className={statusCfg.className}>
                      {statusCfg.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="gap-1 text-xs">
                      {CATEGORY_ICONS[prop.category]}
                      {prop.category}
                    </Badge>
                    {prop.owner && <span className="text-xs text-muted-foreground">par {prop.owner}</span>}
                  </div>
                  {prop.description && (
                    <p className="text-sm text-muted-foreground line-clamp-2">{prop.description}</p>
                  )}
                  <div className="flex items-center gap-1 pt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={(e) => { e.stopPropagation(); openEdit(prop) }}>
                      <Pencil className="size-3 mr-1" /> Modifier
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); handleDelete(prop.id) }}>
                      <Trash2 className="size-3 mr-1" /> Supprimer
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProp ? 'Modifier le prop' : 'Nouveau prop'}
            </DialogTitle>
            <DialogDescription>
              {editingProp
                ? 'Modifiez les détails du prop ou accessoire'
                : 'Remplissez les informations pour créer un nouveau prop'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Image upload */}
            <div className="space-y-2">
              <Label>Photo du prop</Label>
              <ImageUpload
                value={formData.image}
                onChange={(url) => setFormData((p) => ({ ...p, image: url }))}
                onRemove={() => setFormData((p) => ({ ...p, image: '' }))}
                size="lg"
                aspectClass="aspect-video"
                label="Ajouter une photo du prop"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prop-name">Nom *</Label>
                <Input
                  id="prop-name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Nom du prop"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prop-category">Catégorie</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, category: v }))
                  }
                >
                  <SelectTrigger id="prop-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROP_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        <span className="flex items-center gap-1.5">
                          {CATEGORY_ICONS[cat]}
                          {cat}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prop-description">Description</Label>
              <Textarea
                id="prop-description"
                value={formData.description}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Description du prop..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prop-appearance">Apparence</Label>
              <Textarea
                id="prop-appearance"
                value={formData.appearance}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, appearance: e.target.value }))
                }
                placeholder="Description visuelle détaillée..."
                rows={2}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prop-owner">Propriétaire</Label>
                <Input
                  id="prop-owner"
                  value={formData.owner}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, owner: e.target.value }))
                  }
                  placeholder="Personnage ou acteur"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prop-status">Statut</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, status: v }))
                  }
                >
                  <SelectTrigger id="prop-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROP_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        <span className="flex items-center gap-1.5">
                          <Badge variant="secondary" className={STATUS_CONFIG[s].className}>
                            {STATUS_CONFIG[s].label}
                          </Badge>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prop-prompt">Base Prompt (IA)</Label>
              <Textarea
                id="prop-prompt"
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
              {editingProp ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}