'use client'

import { useState, useEffect, useCallback } from 'react'
import { useStudioStore, type Scene, type Shot } from '@/lib/store'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Plus, LayoutGrid, List, Layers, FileText, Camera, Kanban,
  Filter, Clock, Film, Users, GripVertical, ChevronDown, ChevronRight,
  Edit, Trash2, Save, X, ArrowUp, ArrowDown, Play, Sparkles, Eye
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ScrollArea } from '@/components/ui/scroll-area'

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  'in-progress': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  reviewed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  validated: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  locked: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Brouillon', 'in-progress': 'En Cours', reviewed: 'Revue',
  validated: 'Validé', locked: 'Verrouillé',
}

const PRIORITY_COLORS: Record<string, string> = {
  low: 'border-l-zinc-500', medium: 'border-l-amber-500', high: 'border-l-orange-500', critical: 'border-l-red-500',
}

const VIEW_ICONS: Record<string, React.ElementType> = { grid: LayoutGrid, list: List, sequence: Layers, scene: FileText, shot: Camera, pipeline: Kanban }

const VIEW_LABELS: Record<string, string> = {
  grid: 'Grille', list: 'Liste', sequence: 'Séquence', scene: 'Scène', shot: 'Plan', pipeline: 'Pipeline',
}

const emptyScene = (seq: number): Partial<Scene> => ({
  sequence: seq, sceneNumber: String(seq).padStart(2, '0'), title: '', description: '',
  intention: '', dialogue: '', sound: '', lighting: '', camera: '', duration: '00:00',
  status: 'draft', priority: 'medium', tags: '[]', episode: 1, season: 1,
})

export default function StoryboardPanel() {
  const { activeProjectId, storyboardView, setStoryboardView, selectedSceneId, setSelectedSceneId } = useStudioStore()
  const [scenes, setScenes] = useState<Scene[]>([])
  const [loading, setLoading] = useState(true)
  const [episode, setEpisode] = useState(1)
  const [season, setSeason] = useState(1)
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingScene, setEditingScene] = useState<Partial<Scene> | null>(null)
  const [selectedView, setSelectedView] = useState<string>(storyboardView)
  const [openSequences, setOpenSequences] = useState<Set<number>>(new Set())

  const fetchScenes = useCallback(async () => {
    if (!activeProjectId) { setLoading(false); return }
    setLoading(true)
    try {
      const params = new URLSearchParams({ projectId: activeProjectId, episode: String(episode), season: String(season) })
      if (statusFilter !== 'all') params.set('status', statusFilter)
      const res = await fetch(`/api/scenes?${params}`)
      if (res.ok) { const data = await res.json(); setScenes(data) }
    } catch { toast.error('Erreur chargement scènes') }
    finally { setLoading(false) }
  }, [activeProjectId, episode, season, statusFilter])

  useEffect(() => { fetchScenes() }, [fetchScenes])
  useEffect(() => { setStoryboardView(selectedView as any) }, [selectedView, setStoryboardView])

  const handleCreate = () => {
    if (!activeProjectId) return
    const maxSeq = scenes.reduce((m, s) => Math.max(m, s.sequence), 0)
    setEditingScene({ ...emptyScene(maxSeq + 1), projectId: activeProjectId })
    setDialogOpen(true)
  }

  const handleEdit = (scene: Scene) => {
    setEditingScene({ ...scene, tags: scene.tags || '[]' })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!editingScene) return
    try {
      const isUpdate = !!editingScene.id
      const url = isUpdate ? `/api/scenes/${editingScene.id}` : '/api/scenes'
      const method = isUpdate ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingScene),
      })
      if (res.ok) {
        toast.success(isUpdate ? 'Scène mise à jour' : 'Scène créée')
        setDialogOpen(false); setEditingScene(null); fetchScenes()
      } else toast.error('Erreur sauvegarde')
    } catch { toast.error('Erreur réseau') }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cette scène ?')) return
    try {
      const res = await fetch(`/api/scenes/${id}`, { method: 'DELETE' })
      if (res.ok) { toast.success('Scène supprimée'); fetchScenes() }
    } catch { toast.error('Erreur suppression') }
  }

  const updateField = (field: string, value: any) => {
    if (editingScene) setEditingScene({ ...editingScene, [field]: value })
  }

  // ---- Filtered scenes ----
  const filtered = scenes.filter(s => {
    if (priorityFilter !== 'all' && s.priority !== priorityFilter) return false
    return true
  })

  // ---- Grouped by sequence ----
  const sequences = new Map<number, Scene[]>()
  filtered.forEach(s => {
    const list = sequences.get(s.sequence) || []
    list.push(s)
    sequences.set(s.sequence, list)
  })

  const PIPELINE_STATUSES = ['draft', 'in-progress', 'reviewed', 'validated', 'locked']

  if (!activeProjectId) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-muted-foreground">
      <Film className="size-12 opacity-30" />
      <p className="text-sm">Sélectionnez un projet pour accéder au storyboard</p>
      <Button variant="outline" onClick={() => useStudioStore.getState().setActiveView('projects')}>Ouvrir les Projets</Button>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold">Storyboard</h2>
        <div className="flex items-center gap-2 ml-auto">
          <Label className="text-xs text-muted-foreground">S</Label>
          <Input type="number" min={1} value={season} onChange={e => setSeason(+e.target.value)} className="w-16 h-8 text-sm" />
          <Label className="text-xs text-muted-foreground">E</Label>
          <Input type="number" min={1} value={episode} onChange={e => setEpisode(+e.target.value)} className="w-16 h-8 text-sm" />
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 p-3 bg-card rounded-xl border border-border">
        <div className="flex items-center bg-background rounded-lg p-0.5">
          {(Object.entries(VIEW_ICONS)).map(([key, Icon]) => (
            <Button key={key} variant={selectedView === key ? 'secondary' : 'ghost'} size="sm" className="h-7 px-2.5 gap-1.5"
              onClick={() => setSelectedView(key)} title={VIEW_LABELS[key]}>
              <Icon className="size-3.5" />
              <span className="hidden lg:inline text-[11px]">{VIEW_LABELS[key]}</span>
            </Button>
          ))}
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[130px] h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes priorités</SelectItem>
            <SelectItem value="low">Basse</SelectItem>
            <SelectItem value="medium">Moyenne</SelectItem>
            <SelectItem value="high">Haute</SelectItem>
            <SelectItem value="critical">Critique</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" className="ml-auto bg-gradient-to-r from-amber-500 to-amber-600" onClick={handleCreate}>
          <Plus className="size-3.5 mr-1.5" /> Nouvelle Scène
        </Button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Film className="size-10 opacity-30 mb-3" />
          <p className="text-sm">Aucune scène pour cette sélection</p>
        </div>
      ) : selectedView === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(scene => (
            <Card key={scene.id} onClick={() => handleEdit(scene)}
              className={cn('studio-card cursor-pointer p-0 overflow-hidden', PRIORITY_COLORS[scene.priority] || '', 'border-l-4')}>
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-[10px] font-mono bg-amber-500/10 text-amber-400 border-amber-500/30">
                    Sc. {scene.sceneNumber}
                  </Badge>
                  <Badge className={cn('text-[10px]', STATUS_COLORS[scene.status])}>{STATUS_LABELS[scene.status]}</Badge>
                </div>
                <h3 className="font-semibold text-sm line-clamp-1">{scene.title || 'Sans titre'}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2">{scene.description}</p>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <Clock className="size-3" />{scene.duration}
                  <Users className="size-3 ml-1" />{scene._count?.shots || 0} plans
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : selectedView === 'list' ? (
        <div className="space-y-1">
          <div className="grid grid-cols-[60px_1fr_100px_80px_80px_60px] gap-2 px-4 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            <span>N°</span><span>Titre</span><span>Durée</span><span>Statut</span><span>Priorité</span><span></span>
          </div>
          {filtered.map(scene => (
            <div key={scene.id} onClick={() => handleEdit(scene)}
              className="grid grid-cols-[60px_1fr_100px_80px_80px_60px] gap-2 items-center px-4 py-2.5 rounded-lg hover:bg-card cursor-pointer transition-colors border border-transparent hover:border-border">
              <span className="text-xs font-mono text-amber-400">Sc. {scene.sceneNumber}</span>
              <span className="text-sm font-medium truncate">{scene.title || 'Sans titre'}</span>
              <span className="text-xs text-muted-foreground">{scene.duration}</span>
              <Badge className={cn('text-[10px] w-fit', STATUS_COLORS[scene.status])}>{STATUS_LABELS[scene.status]}</Badge>
              <Badge variant="outline" className="text-[10px]">{scene.priority}</Badge>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={e => { e.stopPropagation(); handleDelete(scene.id) }}>
                <Trash2 className="size-3 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      ) : selectedView === 'sequence' ? (
        <div className="space-y-3">
          {Array.from(sequences.entries()).sort(([a], [b]) => a - b).map(([seq, seqScenes]) => {
            const isOpen = openSequences.has(seq)
            return (
              <Collapsible key={seq} open={isOpen} onOpenChange={() => {
                const next = new Set(openSequences)
                if (isOpen) { next.delete(seq) } else { next.add(seq) }
                setOpenSequences(next)
              }}>
                <CollapsibleTrigger className="w-full flex items-center gap-3 p-3 bg-card rounded-xl border border-border hover:border-primary/30 transition-colors">
                  {isOpen ? <ChevronDown className="size-4 text-primary" /> : <ChevronRight className="size-4 text-muted-foreground" />}
                  <Badge variant="outline" className="text-xs">Séquence {seq}</Badge>
                  <span className="text-xs text-muted-foreground">{seqScenes.length} scène(s)</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    Durée totale: {seqScenes.reduce((a, s) => a + (parseInt(s.duration.split(':')[0]) || 0), 0)}min
                  </span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2 ml-6">
                    {seqScenes.map(scene => (
                      <Card key={scene.id} onClick={() => handleEdit(scene)}
                        className={cn('studio-card cursor-pointer p-4 border-l-4', PRIORITY_COLORS[scene.priority])}>
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline" className="text-[10px] font-mono">Sc. {scene.sceneNumber}</Badge>
                          <Badge className={cn('text-[10px]', STATUS_COLORS[scene.status])}>{STATUS_LABELS[scene.status]}</Badge>
                        </div>
                        <h4 className="text-sm font-medium">{scene.title || 'Sans titre'}</h4>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{scene.description}</p>
                      </Card>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            )
          })}
        </div>
      ) : selectedView === 'scene' ? (
        <div className="space-y-4">
          {filtered.map(scene => (
            <Card key={scene.id} className="border border-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono text-sm bg-amber-500/10 text-amber-400">Sc. {scene.sceneNumber}</Badge>
                  <h3 className="text-lg font-semibold">{scene.title || 'Sans titre'}</h3>
                  <Badge className={cn(STATUS_COLORS[scene.status])}>{STATUS_LABELS[scene.status]}</Badge>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(scene)}><Edit className="size-3.5" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(scene.id)}><Trash2 className="size-3.5 text-destructive" /></Button>
                </div>
              </div>
              {scene.description && <p className="text-sm text-muted-foreground">{scene.description}</p>}
              {scene.intention && <div><span className="text-xs text-primary font-medium">Intention:</span><p className="text-sm mt-1">{scene.intention}</p></div>}
              {scene.dialogue && <div><span className="text-xs text-cyan-400 font-medium">Dialogues:</span><p className="text-sm mt-1 italic">{scene.dialogue}</p></div>}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                {scene.lighting && <div><span className="text-muted-foreground">Lumière:</span> <span>{scene.lighting}</span></div>}
                {scene.camera && <div><span className="text-muted-foreground">Caméra:</span> <span>{scene.camera}</span></div>}
                {scene.sound && <div><span className="text-muted-foreground">Son:</span> <span>{scene.sound}</span></div>}
                <div><span className="text-muted-foreground">Durée:</span> <span>{scene.duration}</span></div>
              </div>
              {scene.shots && scene.shots.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Plans ({scene.shots.length})</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {scene.shots.map(shot => (
                      <div key={shot.id} className="text-xs p-2 bg-background rounded-lg border border-border">
                        <Badge variant="outline" className="text-[10px] mr-2">{shot.shotNumber}</Badge>
                        {shot.angle && <Badge variant="secondary" className="text-[10px] mr-1">{shot.angle}</Badge>}
                        {shot.movement && <Badge variant="secondary" className="text-[10px]">{shot.movement}</Badge>}
                        <p className="mt-1 text-muted-foreground">{shot.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : selectedView === 'pipeline' ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {PIPELINE_STATUSES.map(status => {
            const statusScenes = filtered.filter(s => s.status === status)
            return (
              <div key={status} className="min-w-[220px] w-[220px] shrink-0">
                <div className="flex items-center gap-2 mb-3 px-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: status === 'draft' ? '#71717a' : status === 'in-progress' ? '#f59e0b' : status === 'reviewed' ? '#3b82f6' : status === 'validated' ? '#10b981' : '#a855f7' }} />
                  <span className="text-xs font-semibold uppercase tracking-wider">{STATUS_LABELS[status]}</span>
                  <Badge variant="secondary" className="text-[10px] ml-auto">{statusScenes.length}</Badge>
                </div>
                <div className="space-y-2">
                  {statusScenes.map(scene => (
                    <Card key={scene.id} onClick={() => handleEdit(scene)}
                      className="studio-card cursor-pointer p-3 border-l-4 border-l-transparent">
                      <p className="text-xs font-mono text-amber-400 mb-1">Sc. {scene.sceneNumber}</p>
                      <p className="text-sm font-medium line-clamp-1">{scene.title || 'Sans titre'}</p>
                      <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{scene.description}</p>
                    </Card>
                  ))}
                  {statusScenes.length === 0 && <p className="text-[10px] text-muted-foreground text-center py-4">Vide</p>}
                </div>
              </div>
            )
          })}
        </div>
      ) : selectedView === 'shot' ? (
        <div className="space-y-6">
          {filtered.map(scene => (
            <div key={scene.id}>
              <div className="flex items-center gap-3 mb-3">
                <Badge variant="outline" className="font-mono text-xs bg-amber-500/10 text-amber-400">Sc. {scene.sceneNumber}</Badge>
                <h3 className="font-semibold text-sm">{scene.title || 'Sans titre'}</h3>
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => handleEdit(scene)}><Eye className="size-3.5 mr-1" />Détails</Button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 ml-4">
                {(scene.shots || []).map(shot => (
                  <Card key={shot.id} className="p-4 studio-card border border-border">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-[10px] font-mono">Plan {shot.shotNumber}</Badge>
                      {shot.angle && <Badge variant="secondary" className="text-[10px]">{shot.angle}</Badge>}
                    </div>
                    <p className="text-sm">{shot.description || 'Sans description'}</p>
                    <div className="flex gap-2 mt-2 text-[10px] text-muted-foreground">
                      {shot.movement && <span>{shot.movement}</span>}
                      {shot.lens && <span>{shot.lens}</span>}
                      {shot.duration && <span className="ml-auto">{shot.duration}</span>}
                    </div>
                  </Card>
                ))}
                {(!scene.shots || scene.shots.length === 0) && (
                  <p className="text-xs text-muted-foreground col-span-3 ml-2">Aucun plan défini</p>
                )}
              </div>
              <Separator className="mt-4" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Scene Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingScene?.id ? `Sc. ${editingScene.sceneNumber} — ${editingScene.title}` : 'Nouvelle Scène'}</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="info" className="flex-1 overflow-hidden">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="info">Informations</TabsTrigger>
              <TabsTrigger value="dialogue">Dialogues</TabsTrigger>
              <TabsTrigger value="tech">Technique</TabsTrigger>
              <TabsTrigger value="shots">Plans</TabsTrigger>
            </TabsList>
            <ScrollArea className="h-[400px] mt-4">
              <TabsContent value="info" className="space-y-4 px-1">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Numéro de scène</Label><Input value={editingScene?.sceneNumber || ''} onChange={e => updateField('sceneNumber', e.target.value)} className="mt-1" /></div>
                  <div><Label>Titre</Label><Input value={editingScene?.title || ''} onChange={e => updateField('title', e.target.value)} className="mt-1" /></div>
                  <div><Label>Séquence</Label><Input type="number" value={editingScene?.sequence || 1} onChange={e => updateField('sequence', +e.target.value)} className="mt-1" /></div>
                  <div><Label>Durée</Label><Input value={editingScene?.duration || '00:00'} onChange={e => updateField('duration', e.target.value)} placeholder="MM:SS" className="mt-1" /></div>
                  <div><Label>Statut</Label>
                    <Select value={editingScene?.status || 'draft'} onValueChange={v => updateField('status', v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Priorité</Label>
                    <Select value={editingScene?.priority || 'medium'} onValueChange={v => updateField('priority', v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Basse</SelectItem><SelectItem value="medium">Moyenne</SelectItem>
                        <SelectItem value="high">Haute</SelectItem><SelectItem value="critical">Critique</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div><Label>Description</Label><Textarea value={editingScene?.description || ''} onChange={e => updateField('description', e.target.value)} rows={3} className="mt-1" /></div>
                <div><Label>Intention dramatique</Label><Textarea value={editingScene?.intention || ''} onChange={e => updateField('intention', e.target.value)} rows={2} className="mt-1" /></div>
              </TabsContent>
              <TabsContent value="dialogue" className="space-y-4 px-1">
                <div><Label className="text-xs text-cyan-400">Dialogues</Label><Textarea value={editingScene?.dialogue || ''} onChange={e => updateField('dialogue', e.target.value)} rows={12} className="mt-1 font-mono text-sm" placeholder="PERSONNAGE: Dialogue..." /></div>
              </TabsContent>
              <TabsContent value="tech" className="space-y-4 px-1">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Lumière</Label><Input value={editingScene?.lighting || ''} onChange={e => updateField('lighting', e.target.value)} className="mt-1" placeholder="low-key, backlight..." /></div>
                  <div><Label>Caméra</Label><Input value={editingScene?.camera || ''} onChange={e => updateField('camera', e.target.value)} className="mt-1" placeholder="steadicam, dolly..." /></div>
                </div>
                <div><Label>Son</Label><Textarea value={editingScene?.sound || ''} onChange={e => updateField('sound', e.target.value)} rows={3} className="mt-1" /></div>
              </TabsContent>
              <TabsContent value="shots" className="space-y-4 px-1">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Plans ({editingScene?.shots?.length || 0})</p>
                  <Button variant="outline" size="sm" onClick={() => {
                    const shots = [...(editingScene?.shots || [])]
                    shots.push({ id: `local-${Date.now()}`, sceneId: editingScene?.id || '', shotNumber: `${shots.length + 1}A`, description: '', angle: '', movement: '', lens: '', duration: '00:00', notes: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
                    updateField('shots', shots)
                  }}><Plus className="size-3.5 mr-1" /> Ajouter Plan</Button>
                </div>
                <div className="space-y-2">
                  {(editingScene?.shots || []).map((shot, idx) => (
                    <Card key={shot.id} className="p-3 border border-border">
                      <div className="grid grid-cols-[60px_1fr_100px_100px_80px_40px] gap-2 items-center">
                        <Input value={shot.shotNumber} onChange={e => {
                          const shots = [...(editingScene?.shots || [])]; shots[idx] = { ...shots[idx], shotNumber: e.target.value }; updateField('shots', shots)
                        }} className="h-8 text-xs font-mono" />
                        <Input value={shot.description} onChange={e => {
                          const shots = [...(editingScene?.shots || [])]; shots[idx] = { ...shots[idx], description: e.target.value }; updateField('shots', shots)
                        }} className="h-8 text-xs" placeholder="Description du plan" />
                        <Input value={shot.angle} onChange={e => {
                          const shots = [...(editingScene?.shots || [])]; shots[idx] = { ...shots[idx], angle: e.target.value }; updateField('shots', shots)
                        }} className="h-8 text-xs" placeholder="Angle" />
                        <Input value={shot.movement} onChange={e => {
                          const shots = [...(editingScene?.shots || [])]; shots[idx] = { ...shots[idx], movement: e.target.value }; updateField('shots', shots)
                        }} className="h-8 text-xs" placeholder="Mouvement" />
                        <Input value={shot.duration} onChange={e => {
                          const shots = [...(editingScene?.shots || [])]; shots[idx] = { ...shots[idx], duration: e.target.value }; updateField('shots', shots)
                        }} className="h-8 text-xs" placeholder="00:00" />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => {
                          const shots = (editingScene?.shots || []).filter((_, i) => i !== idx); updateField('shots', shots)
                        }}><Trash2 className="size-3 text-destructive" /></Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </ScrollArea>
          </Tabs>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSave}><Save className="size-4 mr-1.5" /> Sauvegarder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}