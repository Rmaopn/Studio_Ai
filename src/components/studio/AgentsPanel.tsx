'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useStudioStore, type Agent } from '@/lib/store'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'

import {
  Bot, Plus, Sparkles, Play, Square, Copy, Trash2, Settings,
  TestTube, Save, Send, Zap, CheckCircle, XCircle, Pencil, Archive
} from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-zinc-400',
  active: 'bg-green-500',
  testing: 'bg-amber-500',
  archived: 'bg-red-500',
}

const STATUS_LABELS: Record<string, string> = {
  all: 'Tous',
  draft: 'Brouillon',
  active: 'Actif',
  testing: 'Test',
  archived: 'Archivé',
}

const STATUS_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  draft: 'secondary',
  active: 'default',
  testing: 'outline',
  archived: 'destructive',
}

const emptyAgent: Omit<Agent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string } = {
  id: undefined,
  projectId: null,
  name: '',
  role: '',
  mission: '',
  context: '',
  objectives: '',
  limits: '',
  tools: '',
  memory: '',
  outputFormat: 'text',
  language: 'fr',
  status: 'draft',
  version: 1,
  systemPrompt: '',
}

interface SuggestedAgent {
  name: string
  role: string
  mission: string
  systemPrompt: string
  objectives: string
  tools: string
  limits: string
}

export default function AgentsPanel() {
  const { activeProjectId } = useStudioStore()

  // State
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingAgent, setEditingAgent] = useState<(typeof emptyAgent)>({ ...emptyAgent })
  const [isNew, setIsNew] = useState(true)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Test sandbox
  const [testPrompt, setTestPrompt] = useState('')
  const [testResponse, setTestResponse] = useState('')
  const [testLoading, setTestLoading] = useState(false)

  // Auto generation
  const [autoDialogOpen, setAutoDialogOpen] = useState(false)
  const [autoLoading, setAutoLoading] = useState(false)
  const [suggestedAgents, setSuggestedAgents] = useState<SuggestedAgent[]>([])
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<number>>(new Set())

  // Generate prompt
  const [generateLoading, setGenerateLoading] = useState(false)

  // Fetch agents
  const fetchAgents = useCallback(async () => {
    try {
      setLoading(true)
      const query = activeProjectId ? `?projectId=${activeProjectId}` : ''
      const res = await fetch(`/api/agents${query}`)
      if (!res.ok) throw new Error('Failed to fetch agents')
      const data = await res.json()
      setAgents(Array.isArray(data) ? data : data.agents || [])
    } catch {
      toast.error('Erreur lors du chargement des agents')
    } finally {
      setLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    fetchAgents()
  }, [fetchAgents])

  // Filtered agents
  const filteredAgents = statusFilter === 'all'
    ? agents
    : agents.filter((a) => a.status === statusFilter)

  // --- CRUD ---

  function handleNew() {
    setIsNew(true)
    setEditingAgent({ ...emptyAgent, projectId: activeProjectId })
    setTestPrompt('')
    setTestResponse('')
    setEditorOpen(true)
  }

  function handleEdit(agent: Agent) {
    setIsNew(false)
    setEditingAgent({ ...agent })
    setTestPrompt('')
    setTestResponse('')
    setEditorOpen(true)
  }

  function handleDuplicate(agent: Agent) {
    const { id, createdAt, updatedAt, version, ...rest } = agent
    setIsNew(true)
    setEditingAgent({ ...rest, projectId: activeProjectId, name: `${agent.name} (copie)`, version: 1 })
    setTestPrompt('')
    setTestResponse('')
    setEditorOpen(true)
  }

  async function handleSave() {
    try {
      if (isNew) {
        const res = await fetch('/api/agents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingAgent),
        })
        if (!res.ok) throw new Error('Failed to create agent')
        toast.success('Agent créé avec succès')
      } else {
        const res = await fetch(`/api/agents/${editingAgent.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingAgent),
        })
        if (!res.ok) throw new Error('Failed to update agent')
        toast.success('Agent mis à jour')
      }
      setEditorOpen(false)
      fetchAgents()
    } catch {
      toast.error("Erreur lors de la sauvegarde de l'agent")
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/agents/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete agent')
      toast.success('Agent supprimé')
      setDeleteId(null)
      fetchAgents()
    } catch {
      toast.error("Erreur lors de la suppression de l'agent")
    }
  }

  async function handleToggleStatus(agent: Agent) {
    const newStatus = agent.status === 'archived' ? 'draft' : 'archived'
    try {
      const res = await fetch(`/api/agents/${agent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...agent, status: newStatus }),
      })
      if (!res.ok) throw new Error('Failed to update status')
      toast.success(newStatus === 'archived' ? 'Agent archivé' : 'Agent réactivé')
      fetchAgents()
    } catch {
      toast.error("Erreur lors du changement de statut")
    }
  }

  // --- Test Sandbox ---

  async function handleRunTest() {
    if (!testPrompt.trim() || !editingAgent.systemPrompt.trim()) {
      toast.error('Le prompt système et le prompt de test sont requis')
      return
    }
    setTestLoading(true)
    setTestResponse('')
    try {
      const res = await fetch('/api/mistral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: editingAgent.systemPrompt },
            { role: 'user', content: testPrompt },
          ],
        }),
      })
      if (!res.ok) throw new Error('Test failed')
      const data = await res.json()
      setTestResponse(data.response || data.content || JSON.stringify(data, null, 2))
    } catch {
      setTestResponse('Erreur lors de l\'exécution du test. Vérifiez que le serveur Mistral est accessible.')
    } finally {
      setTestLoading(false)
    }
  }

  // --- Generate System Prompt ---

  async function handleGeneratePrompt() {
    if (!editingAgent.role.trim() && !editingAgent.mission.trim()) {
      toast.error('Renseignez au moins le rôle ou la mission de l\'agent')
      return
    }
    setGenerateLoading(true)
    try {
      const res = await fetch('/api/mistral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: `Tu es un expert en conception d'agents IA pour le cinéma. Génère un system prompt détaillé et professionnel pour un agent IA avec les spécifications suivantes:
Rôle: ${editingAgent.role}
Mission: ${editingAgent.mission}
Langue: ${editingAgent.language}
Format de sortie: ${editingAgent.outputFormat}

Le prompt système doit être complet, précis et prêt à l'emploi. Réponds UNIQUEMENT avec le prompt système, sans explication ni commentaire.`
            },
            { role: 'user', content: `Génère le système prompt pour l'agent "${editingAgent.name || editingAgent.role}".` },
          ],
        }),
      })
      if (!res.ok) throw new Error('Generation failed')
      const data = await res.json()
      setEditingAgent((prev) => ({
        ...prev,
        systemPrompt: data.response || data.content || '',
      }))
      toast.success('Prompt système généré avec succès')
    } catch {
      toast.error('Erreur lors de la génération du prompt')
    } finally {
      setGenerateLoading(false)
    }
  }

  // --- Auto Generation ---

  async function handleAutoGenerate() {
    setAutoLoading(true)
    setAutoDialogOpen(true)
    setSuggestedAgents([])
    setSelectedSuggestions(new Set())
    try {
      const res = await fetch('/api/mistral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            {
              role: 'system',
              content: `Tu es un expert en production cinématographique et en conception d'agents IA. Tu dois suggérer 3 à 5 agents IA spécialisés pour un projet de cinéma/studio.
Chaque agent doit avoir: name, role, mission, systemPrompt, objectives (une par ligne), tools (une par ligne), limits (une par ligne).
Les agents typiques pour un studio cinéma: Script Doctor, Vérificateur de Continuité, Écrivain de Dialogues, Directeur de Casting IA, Superviseur Effets Visuels, etc.
Réponds UNIQUEMENT en JSON valide sous forme de tableau: [{ "name": "...", "role": "...", "mission": "...", "systemPrompt": "...", "objectives": "...", "tools": "...", "limits": "..." }]`
            },
            { role: 'user', content: `Suggère des agents IA pertinents pour un projet de studio cinéma.` },
          ],
        }),
      })
      if (!res.ok) throw new Error('Auto generation failed')
      const data = await res.json()
      const content = data.response || data.content || ''
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])
        setSuggestedAgents(parsed)
      } else {
        toast.error('Impossible de parser les suggestions')
      }
    } catch {
      toast.error("Erreur lors de la génération automatique d'agents")
    } finally {
      setAutoLoading(false)
    }
  }

  function toggleSuggestion(idx: number) {
    setSelectedSuggestions((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  async function handleCreateSelected() {
    if (selectedSuggestions.size === 0) {
      toast.error('Sélectionnez au moins un agent à créer')
      return
    }
    const toCreate = Array.from(selectedSuggestions).map((idx) => ({
      ...emptyAgent,
      ...suggestedAgents[idx],
      projectId: activeProjectId,
      status: 'draft',
      version: 1,
    }))
    try {
      for (const agent of toCreate) {
        await fetch('/api/agents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(agent),
        })
      }
      toast.success(`${toCreate.length} agent(s) créé(s) avec succès`)
      setAutoDialogOpen(false)
      setSelectedSuggestions(new Set())
      fetchAgents()
    } catch {
      toast.error("Erreur lors de la création des agents")
    }
  }

  // --- Helpers ---

  function updateField<K extends keyof typeof editingAgent>(key: K, value: (typeof editingAgent)[K]) {
    setEditingAgent((prev) => ({ ...prev, [key]: value }))
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    toast.success('Copié dans le presse-papiers')
  }

  // --- Render ---

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-lg bg-amber-500/10">
            <Bot className="size-5 text-amber-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Agents Studio</h2>
            <p className="text-sm text-muted-foreground">
              {agents.length} agent{agents.length > 1 ? 's' : ''} •{' '}
              {agents.filter((a) => a.status === 'active').length} actif{agents.filter((a) => a.status === 'active').length > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleNew} className="bg-amber-500 hover:bg-amber-600 text-white">
            <Plus className="size-4" />
            <span className="sm:inline">Nouvel Agent</span>
          </Button>
          <Button
            onClick={handleAutoGenerate}
            variant="outline"
            className="border-cyan-500/50 text-cyan-600 hover:bg-cyan-500/10 hover:text-cyan-700"
          >
            <Sparkles className="size-4" />
            <span className="sm:inline">Génération Auto</span>
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {Object.entries(STATUS_LABELS).map(([key, label]) => (
          <Button
            key={key}
            variant={statusFilter === key ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(key)}
          >
            {key !== 'all' && (
              <span className={`inline-block size-2 rounded-full mr-1.5 ${STATUS_COLORS[key]}`} />
            )}
            {label}
          </Button>
        ))}
      </div>

      {/* Agents Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-5 bg-muted rounded w-2/3 mb-2" />
                <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                <div className="h-4 bg-muted rounded w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredAgents.length === 0 ? (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Bot className="size-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Aucun agent trouvé</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Créez votre premier agent ou utilisez la génération automatique
            </p>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleNew} size="sm" className="bg-amber-500 hover:bg-amber-600 text-white">
                <Plus className="size-4" />
                Nouvel Agent
              </Button>
              <Button onClick={handleAutoGenerate} size="sm" variant="outline"
                className="border-cyan-500/50 text-cyan-600 hover:bg-cyan-500/10">
                <Sparkles className="size-4" />
                Génération Auto
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAgents.map((agent) => (
            <Card key={agent.id} className="group hover:shadow-md transition-shadow">
              <CardHeader className="pb-0 px-4 pt-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`inline-block size-2.5 rounded-full shrink-0 ${STATUS_COLORS[agent.status] || STATUS_COLORS.draft}`} />
                    <CardTitle className="text-base font-bold truncate">{agent.name}</CardTitle>
                  </div>
                  <Badge variant={STATUS_BADGE_VARIANT[agent.status] || 'secondary'} className="shrink-0 text-[10px]">
                    {STATUS_LABELS[agent.status] || agent.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="px-4 py-3 space-y-3">
                <p className="text-sm text-muted-foreground">{agent.role}</p>
                <p className="text-sm text-muted-foreground/80 line-clamp-1">{agent.mission}</p>
                <Separator />
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Badge variant="outline" className="text-[10px]">
                    v{agent.version}
                  </Badge>
                  <Badge variant="outline" className="text-[10px]">
                    {agent.outputFormat?.toUpperCase()}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] uppercase">
                    {agent.language}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center gap-1 flex-wrap">
                  <Button variant="ghost" size="icon" className="size-8" title="Éditer" onClick={() => handleEdit(agent)}>
                    <Pencil className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8" title="Tester" onClick={() => { handleEdit(agent) }}>
                    <TestTube className="size-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8" title="Dupliquer" onClick={() => handleDuplicate(agent)}>
                    <Copy className="size-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    title={agent.status === 'archived' ? 'Réactiver' : 'Archiver'}
                    onClick={() => handleToggleStatus(agent)}
                  >
                    {agent.status === 'archived' ? <Square className="size-3.5 text-green-500" /> : <Archive className="size-3.5 text-amber-500" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8 text-destructive" title="Supprimer" onClick={() => setDeleteId(agent.id)}>
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ===== Agent Editor Dialog ===== */}
      <Dialog open={editorOpen} onOpenChange={(open) => { if (!open) setEditorOpen(false) }}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <Bot className="size-5 text-amber-500" />
              {isNew ? 'Nouvel Agent' : `Éditer: ${editingAgent.name}`}
            </DialogTitle>
            <DialogDescription>
              Configurez votre agent IA avec ses paramètres, mémoire et prompt système.
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="identite" className="flex-1 flex flex-col min-h-0 px-6">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="identite" className="gap-1.5">
                <Settings className="size-3.5" />
                Identité
              </TabsTrigger>
              <TabsTrigger value="configuration" className="gap-1.5">
                <Zap className="size-3.5" />
                Configuration
              </TabsTrigger>
              <TabsTrigger value="memoire" className="gap-1.5">
                <Save className="size-3.5" />
                Mémoire & Prompt
              </TabsTrigger>
              <TabsTrigger value="test" className="gap-1.5">
                <TestTube className="size-3.5" />
                Test Sandbox
              </TabsTrigger>
            </TabsList>

            <ScrollArea className="flex-1 min-h-0 mt-4 mb-2">
              {/* Tab 1: Identité */}
              <TabsContent value="identite" className="space-y-4 px-1 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="agent-name">Nom</Label>
                    <Input
                      id="agent-name"
                      placeholder="Ex: Script Doctor"
                      value={editingAgent.name}
                      onChange={(e) => updateField('name', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="agent-role">Rôle</Label>
                    <Input
                      id="agent-role"
                      placeholder="Ex: Correcteur de scénario"
                      value={editingAgent.role}
                      onChange={(e) => updateField('role', e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="agent-mission">Mission</Label>
                  <Textarea
                    id="agent-mission"
                    placeholder="Décrivez la mission principale de cet agent..."
                    rows={3}
                    value={editingAgent.mission}
                    onChange={(e) => updateField('mission', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Langue</Label>
                    <Select value={editingAgent.language} onValueChange={(v) => updateField('language', v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fr">Français</SelectItem>
                        <SelectItem value="en">English</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Statut</Label>
                    <Select value={editingAgent.status} onValueChange={(v) => updateField('status', v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Brouillon</SelectItem>
                        <SelectItem value="active">Actif</SelectItem>
                        <SelectItem value="testing">Test</SelectItem>
                        <SelectItem value="archived">Archivé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Format de sortie</Label>
                    <Select value={editingAgent.outputFormat} onValueChange={(v) => updateField('outputFormat', v)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="text">Texte</SelectItem>
                        <SelectItem value="json">JSON</SelectItem>
                        <SelectItem value="markdown">Markdown</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Configuration */}
              <TabsContent value="configuration" className="space-y-4 px-1 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="agent-context">Contexte</Label>
                  <Textarea
                    id="agent-context"
                    placeholder="Décrivez le contexte global dans lequel l'agent opère (projet, univers, contraintes)..."
                    rows={6}
                    value={editingAgent.context}
                    onChange={(e) => updateField('context', e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="agent-objectives">Objectifs <span className="text-muted-foreground text-xs">(un par ligne)</span></Label>
                    <Textarea
                      id="agent-objectives"
                      placeholder="Analyser la cohérence du scénario&#10;Vérifier les dialogues&#10;Suggérer des améliorations"
                      rows={6}
                      value={editingAgent.objectives}
                      onChange={(e) => updateField('objectives', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="agent-limits">Limites <span className="text-muted-foreground text-xs">(un par ligne)</span></Label>
                    <Textarea
                      id="agent-limits"
                      placeholder="Ne pas modifier le style de l'auteur&#10;Respecter les contraintes de budget&#10;Garder les personnages cohérents"
                      rows={6}
                      value={editingAgent.limits}
                      onChange={(e) => updateField('limits', e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="agent-tools">Outils disponibles <span className="text-muted-foreground text-xs">(un par ligne)</span></Label>
                  <Textarea
                    id="agent-tools"
                    placeholder="Recherche dans le scénario&#10;Analyse de personnages&#10;Vérification de continuité&#10;Génération de rapports"
                    rows={4}
                    value={editingAgent.tools}
                    onChange={(e) => updateField('tools', e.target.value)}
                  />
                </div>
              </TabsContent>

              {/* Tab 3: Mémoire & Prompt */}
              <TabsContent value="memoire" className="space-y-4 px-1 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="agent-memory">Mémoire</Label>
                  <Textarea
                    id="agent-memory"
                    placeholder="Informations que l'agent doit mémoriser entre les sessions..."
                    rows={4}
                    value={editingAgent.memory}
                    onChange={(e) => updateField('memory', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="agent-system-prompt">Prompt Système</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="border-cyan-500/50 text-cyan-600 hover:bg-cyan-500/10"
                      onClick={handleGeneratePrompt}
                      disabled={generateLoading}
                    >
                      {generateLoading ? (
                        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : (
                        <Sparkles className="size-3.5" />
                      )}
                      Générer avec Mistral
                    </Button>
                  </div>
                  <Textarea
                    id="agent-system-prompt"
                    placeholder="Tu es un expert en scénarisation cinématographique. Ton rôle est de..."
                    rows={16}
                    value={editingAgent.systemPrompt}
                    onChange={(e) => updateField('systemPrompt', e.target.value)}
                    className="font-mono text-sm bg-zinc-950 text-zinc-100 border-zinc-800 placeholder:text-zinc-500 focus-visible:ring-cyan-500/50 focus-visible:border-cyan-500/50"
                  />
                </div>
              </TabsContent>

              {/* Tab 4: Test Sandbox */}
              <TabsContent value="test" className="space-y-4 px-1 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="test-prompt">Prompt de Test</Label>
                  <Textarea
                    id="test-prompt"
                    placeholder="Entrez un prompt pour tester l'agent..."
                    rows={4}
                    value={testPrompt}
                    onChange={(e) => setTestPrompt(e.target.value)}
                  />
                </div>
                <Button
                  onClick={handleRunTest}
                  disabled={testLoading || !testPrompt.trim()}
                  className="bg-amber-500 hover:bg-amber-600 text-white"
                >
                  {testLoading ? (
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Play className="size-4" />
                  )}
                  Exécuter Test
                </Button>

                {(testResponse || testLoading) && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label>Réponse</Label>
                      {testResponse && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => copyToClipboard(testResponse)}
                        >
                          <Copy className="size-3" />
                          Copier
                        </Button>
                      )}
                    </div>
                    <div className="font-mono text-sm bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-lg p-4 min-h-[150px] max-h-[400px] overflow-y-auto whitespace-pre-wrap">
                      {testLoading ? (
                        <div className="flex items-center gap-2 text-zinc-400">
                          <span className="size-4 animate-spin rounded-full border-2 border-zinc-500 border-t-transparent" />
                          Exécution en cours...
                        </div>
                      ) : testResponse ? (
                        testResponse
                      ) : null}
                    </div>
                  </div>
                )}
              </TabsContent>
            </ScrollArea>

            <DialogFooter className="px-6 pb-6 pt-2 border-t shrink-0">
              <Button variant="outline" onClick={() => setEditorOpen(false)}>
                Annuler
              </Button>
              <Button onClick={handleSave} className="bg-amber-500 hover:bg-amber-600 text-white">
                <Save className="size-4" />
                {isNew ? 'Créer l\'Agent' : 'Sauvegarder'}
              </Button>
            </DialogFooter>
          </Tabs>
        </DialogContent>
      </Dialog>

      {/* ===== Auto Generation Dialog ===== */}
      <Dialog open={autoDialogOpen} onOpenChange={(open) => { if (!open) setAutoDialogOpen(false) }}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-cyan-500" />
              Génération Automatique d'Agents
            </DialogTitle>
            <DialogDescription>
              L'IA analyse votre projet et suggère des agents spécialisés. Sélectionnez ceux que vous souhaitez créer.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 min-h-0 max-h-[50vh] -mx-6 px-6">
            {autoLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3">
                <span className="size-8 animate-spin rounded-full border-3 border-cyan-500 border-t-transparent" />
                <p className="text-sm text-muted-foreground">Analyse en cours et génération des suggestions...</p>
              </div>
            ) : suggestedAgents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Bot className="size-10 mb-3 opacity-30" />
                <p>Aucune suggestion disponible</p>
              </div>
            ) : (
              <div className="space-y-3 py-2">
                {suggestedAgents.map((suggestion, idx) => (
                  <Card
                    key={idx}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedSuggestions.has(idx) ? 'ring-2 ring-cyan-500 border-cyan-500/50' : ''
                    }`}
                    onClick={() => toggleSuggestion(idx)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 size-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          selectedSuggestions.has(idx)
                            ? 'bg-cyan-500 border-cyan-500 text-white'
                            : 'border-muted-foreground/30'
                        }`}>
                          {selectedSuggestions.has(idx) && <CheckCircle className="size-3.5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-sm">{suggestion.name}</span>
                            <Badge variant="outline" className="text-[10px]">{suggestion.role}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">{suggestion.mission}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter className="shrink-0 pt-2 border-t">
            <Button variant="outline" onClick={() => setAutoDialogOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleCreateSelected}
              disabled={selectedSuggestions.size === 0 || autoLoading}
              className="bg-cyan-500 hover:bg-cyan-600 text-white"
            >
              <Plus className="size-4" />
              Créer {selectedSuggestions.size} agent{selectedSuggestions.size > 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation ===== */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open) setDeleteId(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cet agent ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. L'agent et toutes ses configurations seront définitivement supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              <Trash2 className="size-4" />
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}