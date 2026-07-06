'use client'

import { useState, useEffect, useCallback } from 'react'
import { useStudioStore, type Character } from '@/lib/store'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  Plus, Users, Trash2, Wand2, Save, X, User, Eye, Brain, GitBranch, Sparkles, Loader2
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import ImageUpload from '@/components/studio/ImageUpload'

const ROLE_COLORS: Record<string, string> = {
  protagonist: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  antagonist: 'bg-red-500/20 text-red-400 border-red-500/30',
  secondary: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  extra: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
}

const ROLE_LABELS: Record<string, string> = {
  protagonist: 'Protagoniste', antagonist: 'Antagoniste', secondary: 'Secondaire', extra: 'Figurant',
}

export default function CharactersPanel() {
  const { activeProjectId, selectedCharacterId, setSelectedCharacterId } = useStudioStore()
  const [characters, setCharacters] = useState<Character[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingChar, setEditingChar] = useState<Partial<Character> | null>(null)
  const [currentTab, setCurrentTab] = useState('info')
  const [roleFilter, setRoleFilter] = useState('all')
  const [generating, setGenerating] = useState<string | null>(null)

  const fetchCharacters = useCallback(async () => {
    if (!activeProjectId) { setLoading(false); return }
    setLoading(true)
    try {
      const params = new URLSearchParams({ projectId: activeProjectId })
      if (roleFilter !== 'all') params.set('role', roleFilter)
      const res = await fetch(`/api/characters?${params}`)
      if (res.ok) setCharacters(await res.json())
    } catch { toast.error('Erreur chargement personnages') }
    finally { setLoading(false) }
  }, [activeProjectId, roleFilter])

  useEffect(() => { fetchCharacters() }, [fetchCharacters])

  const handleCreate = () => {
    if (!activeProjectId) return
    setEditingChar({
      projectId: activeProjectId, name: 'Nouveau Personnage', role: 'secondary', age: 30,
      gender: '', appearance: '', height: '', style: '', personality: '',
      backstory: '', voice: '', basePrompt: '', currentState: '', image: '',
    })
    setCurrentTab('info')
    setDialogOpen(true)
  }

  const handleEdit = (char: Character) => {
    setEditingChar({ ...char })
    setCurrentTab('info')
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!editingChar) return
    try {
      const isUpdate = !!editingChar.id
      const url = isUpdate ? `/api/characters/${editingChar.id}` : '/api/characters'
      const method = isUpdate ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingChar),
      })
      if (res.ok) {
        toast.success(isUpdate ? 'Personnage mis à jour' : 'Personnage créé')
        setDialogOpen(false); setEditingChar(null); fetchCharacters()
      } else toast.error('Erreur sauvegarde')
    } catch { toast.error('Erreur réseau') }
  }

  const handleDelete = async () => {
    if (!editingChar?.id) return
    try {
      const res = await fetch(`/api/characters/${editingChar.id}`, { method: 'DELETE' })
      if (res.ok) { toast.success('Personnage supprimé'); setDialogOpen(false); setEditingChar(null); fetchCharacters() }
    } catch { toast.error('Erreur suppression') }
  }

  const updateField = (field: string, value: any) => {
    if (editingChar) setEditingChar({ ...editingChar, [field]: value })
  }

  const generateWithMistral = async (field: string) => {
    if (!editingChar) return
    setGenerating(field)
    try {
      let prompt = ''
      if (field === 'appearance') {
        prompt = `Génère une description physique très détaillée et cohérente pour le personnage de série neo-noir suivant : ${editingChar.name}, ${editingChar.role}. Style littéraire cinématographique précis. En français.`
      } else if (field === 'basePrompt') {
        prompt = `Crée un prompt Midjourney / Flux ultra-efficace pour le personnage : ${editingChar.name}. Neo-noir, anamorphic, chiaroscuro, très détaillé. Retourne uniquement le prompt en anglais.`
      }
      const res = await fetch('/api/mistral', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.content) {
          updateField(field, data.content)
          toast.success('Génération terminée')
        }
      } else toast.error('Erreur API Mistral')
    } catch { toast.error('Erreur réseau Mistral') }
    finally { setGenerating(null) }
  }

  if (!activeProjectId) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-muted-foreground">
      <Users className="size-12 opacity-30" />
      <p className="text-sm">Sélectionnez un projet pour gérer les personnages</p>
      <Button variant="outline" onClick={() => useStudioStore.getState().setActiveView('projects')}>Ouvrir les Projets</Button>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-bold">Personnages</h2>
        <div className="flex items-center gap-1 ml-auto">
          {['all', ...Object.keys(ROLE_LABELS)].map(role => (
            <Button key={role} variant={roleFilter === role ? 'secondary' : 'ghost'} size="sm"
              className="h-7 text-xs" onClick={() => setRoleFilter(role)}>
              {role === 'all' ? 'Tous' : ROLE_LABELS[role]}
            </Button>
          ))}
        </div>
        <Button size="sm" className="bg-gradient-to-r from-amber-500 to-amber-600" onClick={handleCreate}>
          <Plus className="size-3.5 mr-1.5" /> Nouveau Personnage
        </Button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      ) : characters.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Users className="size-10 opacity-30 mb-3" />
          <p className="text-sm">Aucun personnage dans ce projet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {characters.map(char => (
            <Card key={char.id} onClick={() => handleEdit(char)} className="studio-card cursor-pointer p-0 overflow-hidden">
              {/* Image area */}
              <div className="relative">
                <ImageUpload
                  value={char.image || ''}
                  onChange={(url) => { const updated = characters.map(c => c.id === char.id ? { ...c, image: url } : c); setCharacters(updated); fetch(`/api/characters/${char.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...char, image: url }) }) }}
                  onRemove={() => { const updated = characters.map(c => c.id === char.id ? { ...c, image: '' } : c); setCharacters(updated); fetch(`/api/characters/${char.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...char, image: '' }) }) }}
                  size="lg"
                  aspectClass="aspect-video"
                  label="Ajouter une photo du personnage"
                />
              </div>
              <div className="p-4 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <Badge className={cn('text-xs', ROLE_COLORS[char.role] || ROLE_COLORS.extra)}>
                    {ROLE_LABELS[char.role] || char.role}
                  </Badge>
                  <span className="text-[10px] text-emerald-400">Continuité OK</span>
                </div>
                <h3 className="text-lg font-semibold mb-1.5">{char.name}</h3>
                <p className="text-sm text-muted-foreground line-clamp-2">{char.appearance || 'Aucune description'}</p>
                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span>{char.age} ans{char.gender ? ` · ${char.gender}` : ''}</span>
                  <Eye className="size-3.5" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Character Editor Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">{editingChar?.name || 'Éditeur de Personnage'}</DialogTitle>
          </DialogHeader>

          <Tabs value={currentTab} onValueChange={setCurrentTab} className="flex-1 overflow-hidden">
            <TabsList>
              <TabsTrigger value="info" className="gap-1.5"><User className="size-3.5" /> Informations</TabsTrigger>
              <TabsTrigger value="appearance" className="gap-1.5"><Eye className="size-3.5" /> Apparence</TabsTrigger>
              <TabsTrigger value="personality" className="gap-1.5"><Brain className="size-3.5" /> Personnalité</TabsTrigger>
              <TabsTrigger value="continuity" className="gap-1.5"><GitBranch className="size-3.5" /> Continuité</TabsTrigger>
              <TabsTrigger value="prompt" className="gap-1.5"><Sparkles className="size-3.5" /> Prompt Visuel</TabsTrigger>
            </TabsList>

            <ScrollArea className="h-[380px] mt-4">
              <TabsContent value="info" className="space-y-4 px-1">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Nom complet</Label><Input value={editingChar?.name || ''} onChange={e => updateField('name', e.target.value)} className="mt-1" /></div>
                  <div><Label>Rôle</Label>
                    <Select value={editingChar?.role || 'secondary'} onValueChange={v => updateField('role', v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(ROLE_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Âge</Label><Input type="number" value={editingChar?.age || 30} onChange={e => updateField('age', +e.target.value)} className="mt-1" /></div>
                  <div><Label>Genre</Label><Input value={editingChar?.gender || ''} onChange={e => updateField('gender', e.target.value)} className="mt-1" placeholder="Femme, Homme..." /></div>
                </div>
                <div className="space-y-2 pt-2">
                  <Label>Photo du personnage</Label>
                  <ImageUpload
                    value={editingChar?.image || ''}
                    onChange={(url) => updateField('image', url)}
                    onRemove={() => updateField('image', '')}
                    size="md"
                    label="Ajouter une photo"
                  />
                </div>
              </TabsContent>

              <TabsContent value="appearance" className="space-y-4 px-1">
                <div><Label>Description physique</Label>
                  <Textarea value={editingChar?.appearance || ''} onChange={e => updateField('appearance', e.target.value)} rows={10} className="mt-1" placeholder="Cheveux, yeux, corpulence, traits distinctifs..." />
                </div>
                <Button variant="outline" size="sm" onClick={() => generateWithMistral('appearance')} disabled={!!generating}>
                  {generating === 'appearance' ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Wand2 className="size-3.5 mr-1.5" />}
                  Générer avec Mistral
                </Button>
              </TabsContent>

              <TabsContent value="personality" className="space-y-4 px-1">
                <div><Label>Personnalité</Label>
                  <Textarea value={editingChar?.personality || ''} onChange={e => updateField('personality', e.target.value)} rows={8} className="mt-1" placeholder="Traits de caractère, motivations, peurs..." />
                </div>
                <div><Label>Histoire</Label>
                  <Textarea value={editingChar?.backstory || ''} onChange={e => updateField('backstory', e.target.value)} rows={6} className="mt-1" placeholder="Passé du personnage..." />
                </div>
                <div><Label>Voix</Label>
                  <Textarea value={editingChar?.voice || ''} onChange={e => updateField('voice', e.target.value)} rows={3} className="mt-1" placeholder="Timbre, débit, particularités vocales..." />
                </div>
              </TabsContent>

              <TabsContent value="continuity" className="space-y-4 px-1">
                <div><Label>État actuel dans l'histoire</Label>
                  <Textarea value={editingChar?.currentState || ''} onChange={e => updateField('currentState', e.target.value)} rows={10} className="mt-1" placeholder="Où en est le personnage ? Que sait-il ? Comment se sent-il ?" />
                </div>
              </TabsContent>

              <TabsContent value="prompt" className="space-y-4 px-1">
                <div><Label className="text-xs text-cyan-400">Prompt Visuel (pour génération d'images)</Label>
                  <Textarea value={editingChar?.basePrompt || ''} onChange={e => updateField('basePrompt', e.target.value)} rows={10} className="mt-1 font-mono text-sm bg-black/50" placeholder="Prompt Midjourney / Flux optimisé..." />
                </div>
                <Button variant="outline" size="sm" onClick={() => generateWithMistral('basePrompt')} disabled={!!generating}>
                  {generating === 'basePrompt' ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Sparkles className="size-3.5 mr-1.5" />}
                  Générer Prompt Optimisé
                </Button>
              </TabsContent>
            </ScrollArea>
          </Tabs>

          <DialogFooter className="flex justify-between">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="text-destructive hover:text-destructive">
                  <Trash2 className="size-3.5 mr-1.5" /> Supprimer
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Supprimer ce personnage ?</AlertDialogTitle>
                  <AlertDialogDescription>Cette action est irréversible. Toutes les données associées seront perdues.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>Supprimer</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button className="bg-emerald-600 hover:bg-emerald-500" onClick={handleSave}>
                <Save className="size-3.5 mr-1.5" /> Sauvegarder
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}