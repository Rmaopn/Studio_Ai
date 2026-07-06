'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  GitBranch,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CheckCircle2,
  Circle,
  ShieldCheck,
  Film,
  MoreHorizontal,
  AlertTriangle,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useStudioStore } from '@/lib/store'
import type { ContinuityEntry } from '@/lib/store'

const CONTINUITY_CATEGORIES = [
  'Personnage',
  'Prop',
  'Lieu',
  'Émotion',
  'Costume',
  'Action',
  'État',
] as const

const CATEGORY_COLORS: Record<string, string> = {
  Personnage:
    'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300',
  Prop: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  Lieu: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300',
  Émotion: 'bg-pink-100 text-pink-800 dark:bg-pink-900/40 dark:text-pink-300',
  Costume: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  Action: 'bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300',
  État: 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300',
}

const CHECKED_FILTERS = [
  { value: 'all', label: 'Tous' },
  { value: 'checked', label: 'Vérifié' },
  { value: 'unchecked', label: 'Non vérifié' },
] as const

const EMPTY_ENTRY = {
  episode: 1,
  season: 1,
  sceneRef: '',
  category: 'Personnage',
  entry: '',
}

export default function ContinuityPanel() {
  const activeProjectId = useStudioStore((s) => s.activeProjectId)
  const [entries, setEntries] = useState<ContinuityEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [episodeFilter, setEpisodeFilter] = useState<string>('all')
  const [seasonFilter, setSeasonFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [checkedFilter, setCheckedFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<ContinuityEntry | null>(null)
  const [formData, setFormData] = useState(EMPTY_ENTRY)
  const [saving, setSaving] = useState(false)
  const [coherenceDialogOpen, setCoherenceDialogOpen] = useState(false)
  const [coherenceLoading, setCoherenceLoading] = useState(false)
  const [coherenceResult, setCoherenceResult] = useState<string>('')

  const fetchEntries = useCallback(async () => {
    if (!activeProjectId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/continuity?projectId=${activeProjectId}`)
      if (!res.ok) throw new Error('Erreur de chargement')
      const data = await res.json()
      setEntries(data)
    } catch {
      toast.error('Impossible de charger les entrées de continuité')
    } finally {
      setLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    fetchEntries()
  }, [fetchEntries])

  // Derive available episodes/seasons from data
  const allEpisodes = Array.from(new Set(entries.map((e) => e.episode))).sort(
    (a, b) => a - b
  )
  const allSeasons = Array.from(new Set(entries.map((e) => e.season))).sort(
    (a, b) => a - b
  )

  const filteredEntries = entries.filter((e) => {
    if (episodeFilter !== 'all' && e.episode !== Number(episodeFilter)) return false
    if (seasonFilter !== 'all' && e.season !== Number(seasonFilter)) return false
    if (categoryFilter !== 'all' && e.category !== categoryFilter) return false
    if (checkedFilter === 'checked' && !e.checked) return false
    if (checkedFilter === 'unchecked' && e.checked) return false
    return true
  })

  const openCreate = () => {
    setEditingEntry(null)
    setFormData(EMPTY_ENTRY)
    setDialogOpen(true)
  }

  const openEdit = (entry: ContinuityEntry) => {
    setEditingEntry(entry)
    setFormData({
      episode: entry.episode,
      season: entry.season,
      sceneRef: entry.sceneRef,
      category: entry.category,
      entry: entry.entry,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!activeProjectId || !formData.entry.trim()) {
      toast.error("Le contenu de l'entrée est requis")
      return
    }
    setSaving(true)
    try {
      const url = editingEntry
        ? `/api/continuity/${editingEntry.id}`
        : '/api/continuity'
      const method = editingEntry ? 'PUT' : 'POST'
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
      toast.success(editingEntry ? 'Entrée mise à jour' : 'Entrée créée')
      setDialogOpen(false)
      fetchEntries()
    } catch {
      toast.error("Impossible de sauvegarder l'entrée")
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/continuity/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erreur de suppression')
      toast.success('Entrée supprimée')
      fetchEntries()
    } catch {
      toast.error("Impossible de supprimer l'entrée")
    }
  }

  const handleToggleChecked = async (entry: ContinuityEntry) => {
    try {
      const res = await fetch(`/api/continuity/${entry.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...entry,
          checked: !entry.checked,
        }),
      })
      if (!res.ok) throw new Error('Erreur de mise à jour')
      fetchEntries()
    } catch {
      toast.error("Impossible de mettre à jour le statut")
    }
  }

  const handleCheckCoherence = async () => {
    const uncheckedEntries = entries.filter((e) => !e.checked)
    if (uncheckedEntries.length === 0) {
      toast.info('Toutes les entrées sont déjà vérifiées')
      return
    }
    setCoherenceLoading(true)
    setCoherenceResult('')
    setCoherenceDialogOpen(true)
    try {
      const entriesText = uncheckedEntries
        .map(
          (e) =>
            `[S${e.season}E${e.episode} - Scène ${e.sceneRef}] [${e.category}] ${e.entry}`
        )
        .join('\n')

      const res = await fetch('/api/mistral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Tu es un script doctor spécialisé en continuité narrative pour le cinéma et la série TV.

Voici une liste d'entrées de continuité non vérifiées. Analyse-les et identifie les incohérences, contradictions ou problèmes potentiels :

${entriesText}

Pour chaque incohérence trouvée, indique :
- Les entrées concernées (référence de scène)
- Le type de problème
- La description du problème
- Une suggestion de correction

Si tout est cohérent, indique-le. Réponds en français de manière claire et structurée.`,
        }),
      })
      if (!res.ok) throw new Error('Erreur de vérification')
      const data = await res.json()
      const content =
        typeof data === 'string'
          ? data
          : data.content || data.text || JSON.stringify(data)
      setCoherenceResult(content)
    } catch {
      setCoherenceResult(
        "Impossible d'obtenir une analyse de Mistral. Vérifiez votre connexion ou réessayez."
      )
      toast.error('Erreur lors de la vérification de cohérence')
    } finally {
      setCoherenceLoading(false)
    }
  }

  if (!activeProjectId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <GitBranch className="size-12 text-muted-foreground/40 mb-4" />
        <p className="text-lg font-medium text-muted-foreground">
          Sélectionnez un projet
        </p>
        <p className="text-sm text-muted-foreground/70 mt-1">
          Choisissez un projet pour gérer sa continuité narrative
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
            <GitBranch className="size-6 text-primary" />
            Continuité Narrative
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            Suivez la cohérence de votre récit à travers les scènes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCheckCoherence}
            className="gap-1.5"
          >
            <ShieldCheck className="size-4" />
            Vérifier Cohérence
          </Button>
          <Button onClick={openCreate} size="sm">
            <Plus className="size-4 mr-1" />
            Nouvelle Entrée
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row flex-wrap gap-2">
        <Select value={episodeFilter} onValueChange={setEpisodeFilter}>
          <SelectTrigger className="w-auto min-w-[130px]" size="sm">
            <SelectValue placeholder="Épisode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les épisodes</SelectItem>
            {allEpisodes.map((ep) => (
              <SelectItem key={ep} value={String(ep)}>
                Épisode {ep}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={seasonFilter} onValueChange={setSeasonFilter}>
          <SelectTrigger className="w-auto min-w-[130px]" size="sm">
            <SelectValue placeholder="Saison" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les saisons</SelectItem>
            {allSeasons.map((s) => (
              <SelectItem key={s} value={String(s)}>
                Saison {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-auto min-w-[130px]" size="sm">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les catégories</SelectItem>
            {CONTINUITY_CATEGORIES.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1">
          {CHECKED_FILTERS.map((f) => (
            <Button
              key={f.value}
              variant={checkedFilter === f.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCheckedFilter(f.value)}
            >
              {f.value === 'checked' && <CheckCircle2 className="size-3.5 mr-1" />}
              {f.value === 'unchecked' && <Circle className="size-3.5 mr-1" />}
              {f.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredEntries.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <GitBranch className="size-10 text-muted-foreground/30 mb-3" />
          <p className="text-muted-foreground">Aucune entrée de continuité trouvée</p>
          <Button variant="outline" size="sm" onClick={openCreate} className="mt-3">
            <Plus className="size-4 mr-1" />
            Créer une entrée
          </Button>
        </div>
      )}

      {/* List of continuity entries */}
      {!loading && filteredEntries.length > 0 && (
        <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
          {filteredEntries.map((entry) => (
            <Card key={entry.id} className="py-3 gap-3 hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  <div className="pt-0.5">
                    <Checkbox
                      checked={entry.checked}
                      onCheckedChange={() => handleToggleChecked(entry)}
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 space-y-2">
                    {/* Badges row */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {entry.sceneRef && (
                        <Badge variant="outline" className="text-xs gap-1">
                          <Film className="size-3" />
                          {entry.sceneRef}
                        </Badge>
                      )}
                      <Badge
                        variant="secondary"
                        className={`text-xs ${CATEGORY_COLORS[entry.category] || ''}`}
                      >
                        {entry.category}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        S{entry.season}E{entry.episode}
                      </Badge>
                      {entry.checked && (
                        <Badge
                          variant="secondary"
                          className="bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 text-xs gap-1"
                        >
                          <CheckCircle2 className="size-3" />
                          Vérifié
                        </Badge>
                      )}
                    </div>

                    {/* Entry text */}
                    <p
                      className={`text-sm leading-relaxed ${
                        entry.checked
                          ? 'text-muted-foreground line-through decoration-muted-foreground/50'
                          : 'text-foreground'
                      }`}
                    >
                      {entry.entry}
                    </p>
                  </div>

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 shrink-0"
                      >
                        <MoreHorizontal className="size-4" />
                        <span className="sr-only">Actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => openEdit(entry)}>
                        <Pencil className="size-4 mr-2" />
                        Modifier
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => handleDelete(entry.id)}
                      >
                        <Trash2 className="size-4 mr-2" />
                        Supprimer
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEntry ? 'Modifier l\'entrée' : 'Nouvelle entrée'}
            </DialogTitle>
            <DialogDescription>
              {editingEntry
                ? 'Modifiez les détails de l\'entrée de continuité'
                : 'Enregistrez un élément de continuité narrative'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cont-episode">Épisode</Label>
                <Input
                  id="cont-episode"
                  type="number"
                  min={1}
                  value={formData.episode}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      episode: parseInt(e.target.value) || 1,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cont-season">Saison</Label>
                <Input
                  id="cont-season"
                  type="number"
                  min={1}
                  value={formData.season}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      season: parseInt(e.target.value) || 1,
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cont-scene">Réf. Scène</Label>
                <Input
                  id="cont-scene"
                  value={formData.sceneRef}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, sceneRef: e.target.value }))
                  }
                  placeholder="ex: Sc. 12A"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cont-category">Catégorie</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, category: v }))
                  }
                >
                  <SelectTrigger id="cont-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONTINUITY_CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cont-entry">Entrée *</Label>
              <Textarea
                id="cont-entry"
                value={formData.entry}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, entry: e.target.value }))
                }
                placeholder="Décrivez l'élément de continuité à suivre..."
                rows={4}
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
              {editingEntry ? 'Mettre à jour' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Coherence Check Dialog */}
      <Dialog open={coherenceDialogOpen} onOpenChange={setCoherenceDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="size-5" />
              Vérification de Cohérence
            </DialogTitle>
            <DialogDescription>
              Analyse des {entries.filter((e) => !e.checked).length} entrées non vérifiées par Mistral
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            {coherenceLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <Loader2 className="size-8 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">
                  Analyse en cours par Mistral...
                </p>
              </div>
            ) : coherenceResult ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                {coherenceResult.startsWith('```') ? (
                  <pre className="whitespace-pre-wrap text-sm bg-muted/50 rounded-lg p-4 overflow-auto max-h-[50vh]">
                    {coherenceResult
                      .replace(/```(?:json|markdown)?\n?/g, '')
                      .replace(/```$/g, '')
                      .trim()}
                  </pre>
                ) : (
                  <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[50vh] overflow-auto">
                    {coherenceResult}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button onClick={() => setCoherenceDialogOpen(false)}>
              Fermer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}