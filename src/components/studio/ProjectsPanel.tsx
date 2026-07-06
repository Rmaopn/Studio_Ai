'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Plus,
  Film,
  Copy,
  Archive,
  Trash2,
  FolderOpen,
  MoreVertical,
  Search,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useStudioStore } from '@/lib/store'
import type { Project } from '@/lib/store'
import { toast } from 'sonner'

// ── Types ────────────────────────────────────────────────────────────────────

interface ProjectFormData {
  name: string
  type: string
  status: string
  language: string
  visualStyle: string
  themes: string
}

const EMPTY_FORM: ProjectFormData = {
  name: '',
  type: 'film',
  status: 'draft',
  language: 'fr',
  visualStyle: '',
  themes: '',
}

const PROJECT_TYPES = [
  { value: 'film', label: 'Film' },
  { value: 'serie', label: 'Série' },
  { value: 'episode', label: 'Épisode' },
  { value: 'pilote', label: 'Pilote' },
  { value: 'court-format', label: 'Court Format' },
]

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Brouillon' },
  { value: 'active', label: 'Actif' },
  { value: 'completed', label: 'Terminé' },
  { value: 'archived', label: 'Archivé' },
]

const LANGUAGE_OPTIONS = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'pt', label: 'Português' },
  { value: 'ja', label: '日本語' },
  { value: 'zh', label: '中文' },
]

// ── Helpers ──────────────────────────────────────────────────────────────────

function statusDot(status: string) {
  const colorMap: Record<string, string> = {
    active: 'bg-emerald-500',
    draft: 'bg-amber-500',
    archived: 'bg-zinc-400',
    completed: 'bg-teal-500',
  }
  return colorMap[status] ?? 'bg-zinc-400'
}

function statusLabel(status: string) {
  const map: Record<string, string> = {
    active: 'Actif',
    draft: 'Brouillon',
    archived: 'Archivé',
    completed: 'Terminé',
  }
  return map[status] ?? status
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function typeLabel(type: string) {
  const map: Record<string, string> = {
    film: 'Film',
    serie: 'Série',
    episode: 'Épisode',
    pilote: 'Pilote',
    'court-format': 'Court Format',
  }
  return map[type] ?? type
}

// ── Project Card Skeleton ────────────────────────────────────────────────────

function ProjectCardSkeleton() {
  return (
    <Card className="py-0 gap-0">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-5 w-40" />
            <div className="flex gap-2">
              <Skeleton className="h-5 w-16 rounded-md" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
          </div>
          <Skeleton className="size-8 rounded-md" />
        </div>
        <div className="flex gap-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-5 w-14 rounded-md" />
          <Skeleton className="h-5 w-14 rounded-md" />
        </div>
        <Skeleton className="h-3 w-28" />
      </CardContent>
    </Card>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function ProjectsPanel() {
  const { setActiveView, setActiveProjectId } = useStudioStore()

  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [formData, setFormData] = useState<ProjectFormData>(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  // Delete dialog state
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState(false)

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects')
      const data = await res.json()
      setProjects(Array.isArray(data) ? data : data?.data ?? [])
    } catch {
      toast.error('Erreur lors du chargement des projets')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  // ── Filtering ──────────────────────────────────────────────────────────────
  const filteredProjects = projects
    .filter((p) => {
      if (filterStatus !== 'all' && p.status !== filterStatus) return false
      if (searchQuery) {
        const q = searchQuery.toLowerCase()
        return (
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.themes.toLowerCase().includes(q)
        )
      }
      return true
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )

  // ── Dialog handlers ────────────────────────────────────────────────────────
  function openCreateDialog() {
    setEditingProject(null)
    setFormData(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openDuplicateDialog(project: Project) {
    setEditingProject(null)
    setFormData({
      name: `${project.name} (copie)`,
      type: project.type,
      status: 'draft',
      language: project.language,
      visualStyle: project.visualStyle,
      themes: project.themes,
    })
    setDialogOpen(true)
  }

  function openEditDialog(project: Project) {
    setEditingProject(project)
    setFormData({
      name: project.name,
      type: project.type,
      status: project.status,
      language: project.language,
      visualStyle: project.visualStyle,
      themes: project.themes,
    })
    setDialogOpen(true)
  }

  // ── CRUD handlers ──────────────────────────────────────────────────────────
  async function handleSave() {
    if (!formData.name.trim()) {
      toast.error('Le nom du projet est requis')
      return
    }
    setSaving(true)
    try {
      if (editingProject) {
        // Update
        const res = await fetch(`/api/projects/${editingProject.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        if (!res.ok) throw new Error()
        toast.success(`Projet "${formData.name}" mis à jour`)
      } else {
        // Create
        const res = await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        if (!res.ok) throw new Error()
        toast.success(`Projet "${formData.name}" créé`)
      }
      setDialogOpen(false)
      fetchProjects()
    } catch {
      toast.error(
        editingProject
          ? "Erreur lors de la mise à jour"
          : "Erreur lors de la création"
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error()
      toast.success(`Projet "${deleteTarget.name}" supprimé`)
      setDeleteTarget(null)
      fetchProjects()
    } catch {
      toast.error('Erreur lors de la suppression')
    } finally {
      setDeleting(false)
    }
  }

  async function handleArchive(project: Project) {
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'archived' }),
      })
      if (!res.ok) throw new Error()
      toast.success(`Projet "${project.name}" archivé`)
      fetchProjects()
    } catch {
      toast.error("Erreur lors de l'archivage")
    }
  }

  function handleOpen(project: Project) {
    setActiveProjectId(project.id)
    setActiveView('storyboard')
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-5 p-1">
      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
            <Film className="size-5" />
            Projets
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {projects.length} projet{projects.length !== 1 ? 's' : ''} au total
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              placeholder="Rechercher..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 w-48 md:w-56 text-sm"
            />
          </div>

          {/* Status filter */}
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="h-9 w-36 text-sm">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="active">Actif</SelectItem>
              <SelectItem value="draft">Brouillon</SelectItem>
              <SelectItem value="archived">Archivé</SelectItem>
              <SelectItem value="completed">Terminé</SelectItem>
            </SelectContent>
          </Select>

          {/* New project button */}
          <Button
            onClick={openCreateDialog}
            className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-md hover:shadow-lg transition-all"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">Nouveau Projet</span>
          </Button>
        </div>
      </div>

      {/* ── Project Grid ─────────────────────────────────────────────────────── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <ProjectCardSkeleton key={i} />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="rounded-2xl bg-muted p-4 mb-4">
            <FolderOpen className="size-8 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium">Aucun projet trouvé</p>
          <p className="text-xs text-muted-foreground mt-1">
            {searchQuery || filterStatus !== 'all'
              ? 'Essayez de modifier vos filtres'
              : 'Créez votre premier projet pour commencer'}
          </p>
          {!searchQuery && filterStatus === 'all' && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={openCreateDialog}
            >
              <Plus className="size-3.5" />
              Créer un projet
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProjects.map((project) => (
            <Card
              key={project.id}
              className="py-0 gap-0 group hover:shadow-md transition-shadow"
            >
              <CardContent className="p-5 space-y-3">
                {/* Top: name + menu */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-sm truncate">
                      {project.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1.5">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">
                        {typeLabel(project.type)}
                      </Badge>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span
                          className={`size-2 rounded-full shrink-0 ${statusDot(project.status)}`}
                        />
                        {statusLabel(project.status)}
                      </span>
                    </div>
                  </div>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <MoreVertical className="size-4" />
                        <span className="sr-only">Actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem onClick={() => handleOpen(project)}>
                        <FolderOpen className="size-4" />
                        Ouvrir
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => openEditDialog(project)}>
                        <Film className="size-4" />
                        Modifier
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => openDuplicateDialog(project)}
                      >
                        <Copy className="size-4" />
                        Dupliquer
                      </DropdownMenuItem>
                      {project.status !== 'archived' && (
                        <DropdownMenuItem
                          onClick={() => handleArchive(project)}
                        >
                          <Archive className="size-4" />
                          Archiver
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => setDeleteTarget(project)}
                      >
                        <Trash2 className="size-4" />
                        Supprimer
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Stats row */}
                <div className="flex gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    {project._count?.scenes ?? 0} scènes
                  </span>
                  <span className="flex items-center gap-1">
                    {project._count?.characters ?? 0} personnages
                  </span>
                  <span className="flex items-center gap-1">
                    {project._count?.locations ?? 0} lieux
                  </span>
                </div>

                {/* Badges row */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0 uppercase">
                    {project.language}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                    v{project.version}
                  </Badge>
                </div>

                {/* Created date */}
                <p className="text-[11px] text-muted-foreground">
                  Créé le {formatDate(project.createdAt)}
                </p>

                {/* Action buttons */}
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    className="h-8 text-xs flex-1"
                    onClick={() => handleOpen(project)}
                  >
                    <FolderOpen className="size-3.5" />
                    Ouvrir
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => openDuplicateDialog(project)}
                  >
                    <Copy className="size-3.5" />
                  </Button>
                  {project.status !== 'archived' ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs text-muted-foreground"
                      onClick={() => handleArchive(project)}
                    >
                      <Archive className="size-3.5" />
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs text-destructive hover:text-destructive"
                    onClick={() => setDeleteTarget(project)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Create / Edit Dialog ─────────────────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProject ? 'Modifier le Projet' : 'Nouveau Projet'}
            </DialogTitle>
            <DialogDescription>
              {editingProject
                ? 'Modifiez les informations du projet.'
                : 'Remplissez les informations pour créer un nouveau projet.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Name */}
            <div className="grid gap-2">
              <Label htmlFor="project-name">Nom du projet *</Label>
              <Input
                id="project-name"
                placeholder="Mon super projet"
                value={formData.name}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, name: e.target.value }))
                }
              />
            </div>

            {/* Type + Status */}
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(v) =>
                    setFormData((f) => ({ ...f, type: v }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROJECT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Statut</Label>
                <Select
                  value={formData.status}
                  onValueChange={(v) =>
                    setFormData((f) => ({ ...f, status: v }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Language */}
            <div className="grid gap-2">
              <Label>Langue</Label>
              <Select
                value={formData.language}
                onValueChange={(v) =>
                  setFormData((f) => ({ ...f, language: v }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGE_OPTIONS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Visual Style */}
            <div className="grid gap-2">
              <Label htmlFor="visual-style">Style visuel</Label>
              <Textarea
                id="visual-style"
                placeholder="Décrivez le style visuel du projet..."
                value={formData.visualStyle}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, visualStyle: e.target.value }))
                }
                rows={3}
              />
            </div>

            {/* Themes */}
            <div className="grid gap-2">
              <Label htmlFor="themes">Thèmes</Label>
              <Input
                id="themes"
                placeholder="Drame, Thriller, Sci-fi (séparés par des virgules)"
                value={formData.themes}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, themes: e.target.value }))
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Séparez les thèmes par des virgules
              </p>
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
              {saving ? 'Enregistrement...' : editingProject ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation Dialog ───────────────────────────────────────── */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer le projet ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le projet{' '}
              <strong>{deleteTarget?.name}</strong> et toutes ses données
              associées seront définitivement supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleting ? 'Suppression...' : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}