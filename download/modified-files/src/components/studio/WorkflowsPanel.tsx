'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { useStudioStore, type Workflow } from '@/lib/store'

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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'

import {
  Plus, Play, Copy, Trash2, Settings, Workflow, TestTube,
  Webhook, Link, CheckCircle, XCircle, Save, Send, Zap, Pencil
} from 'lucide-react'

const TRIGGER_LABELS: Record<string, string> = {
  manual: 'Manuel',
  auto: 'Automatique',
  webhook: 'Webhook',
}

const TRIGGER_COLORS: Record<string, string> = {
  manual: 'text-zinc-600 border-zinc-300',
  auto: 'text-emerald-600 border-emerald-300',
  webhook: 'text-violet-600 border-violet-300',
}

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-zinc-400',
  active: 'bg-green-500',
  testing: 'bg-amber-500',
  archived: 'bg-red-500',
}

const STATUS_LABELS: Record<string, string> = {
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

const emptyWorkflow: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'> & { id?: string } = {
  id: undefined,
  projectId: null,
  name: '',
  description: '',
  webhookUrl: '',
  payload: '{\n  \n}',
  trigger: 'manual',
  status: 'draft',
  lastRun: null,
}

export default function WorkflowsPanel() {
  const { activeProjectId } = useStudioStore()

  // State
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [loading, setLoading] = useState(true)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingWorkflow, setEditingWorkflow] = useState<(typeof emptyWorkflow)>({ ...emptyWorkflow })
  const [isNew, setIsNew] = useState(true)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Connection
  const [n8nConnected, setN8nConnected] = useState(false)
  const [n8nBaseUrl, setN8nBaseUrl] = useState('')
  const [connectionLoading, setConnectionLoading] = useState(false)

  // Webhook test
  const [webhookTestLoading, setWebhookTestLoading] = useState(false)
  const [webhookTestResponse, setWebhookTestResponse] = useState('')
  const [webhookTestSuccess, setWebhookTestSuccess] = useState<boolean | null>(null)

  // Connection test
  const [connTestLoading, setConnTestLoading] = useState(false)
  const [connTestResult, setConnTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // Execute workflow
  const [executingId, setExecutingId] = useState<string | null>(null)

  // Fetch n8n settings
  const fetchN8nSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings?category=n8n')
      if (res.ok) {
        const data = await res.json()
        const settings = Array.isArray(data) ? data : data.settings || data
        const n8nSetting = settings.find?.(
          (s: { key?: string; category?: string; name?: string }) =>
            s.key === 'n8n_base_url' || s.name === 'n8n_base_url' || s.category === 'n8n'
        )
        if (n8nSetting) {
          const url = n8nSetting.value || n8nSetting.url || ''
          setN8nBaseUrl(url)
          setN8nConnected(!!url)
        }
      }
    } catch {
      // silently fail — connection status stays false
    }
  }, [])

  // Fetch workflows
  const fetchWorkflows = useCallback(async () => {
    try {
      setLoading(true)
      const query = activeProjectId ? `?projectId=${activeProjectId}` : ''
      const res = await fetch(`/api/workflows${query}`)
      if (!res.ok) throw new Error('Failed to fetch workflows')
      const data = await res.json()
      setWorkflows(Array.isArray(data) ? data : data.workflows || [])
    } catch {
      toast.error('Erreur lors du chargement des workflows')
    } finally {
      setLoading(false)
    }
  }, [activeProjectId])

  useEffect(() => {
    fetchN8nSettings()
    fetchWorkflows()
  }, [fetchN8nSettings, fetchWorkflows])

  // --- Helpers ---

  function updateField<K extends keyof typeof editingWorkflow>(key: K, value: (typeof editingWorkflow)[K]) {
    setEditingWorkflow((prev) => ({ ...prev, [key]: value }))
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    toast.success('Copié dans le presse-papiers')
  }

  function truncateUrl(url: string, maxLen = 40) {
    if (url.length <= maxLen) return url
    return url.slice(0, maxLen) + '...'
  }

  function formatDate(dateStr: string | null) {
    if (!dateStr) return 'Jamais'
    try {
      return new Date(dateStr).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  function validateJSON(str: string): boolean {
    try {
      JSON.parse(str)
      return true
    } catch {
      return false
    }
  }

  // --- CRUD ---

  function handleNew() {
    setIsNew(true)
    setEditingWorkflow({ ...emptyWorkflow, projectId: activeProjectId })
    setWebhookTestResponse('')
    setWebhookTestSuccess(null)
    setEditorOpen(true)
  }

  function handleEdit(wf: Workflow) {
    setIsNew(false)
    setEditingWorkflow({ ...wf })
    setWebhookTestResponse('')
    setWebhookTestSuccess(null)
    setEditorOpen(true)
  }

  async function handleSave() {
    if (!validateJSON(editingWorkflow.payload)) {
      toast.error('Le payload doit être un JSON valide')
      return
    }
    try {
      if (isNew) {
        const res = await fetch('/api/workflows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingWorkflow),
        })
        const errorData = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(errorData.error || 'Failed to create workflow')
        toast.success('Workflow créé avec succès')
      } else {
        const res = await fetch(`/api/workflows/${editingWorkflow.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editingWorkflow),
        })
        const errorData = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(errorData.error || 'Failed to update workflow')
        toast.success('Workflow mis à jour')
      }
      setEditorOpen(false)
      fetchWorkflows()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du workflow')
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    try {
      const res = await fetch(`/api/workflows/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete workflow')
      toast.success('Workflow supprimé')
      setDeleteId(null)
      fetchWorkflows()
    } catch {
      toast.error('Erreur lors de la suppression du workflow')
    }
  }

  // --- Execute Workflow ---

  async function handleExecute(wf: Workflow) {
    if (!wf.webhookUrl) {
      toast.error('Ce workflow n\'a pas d\'URL webhook configurée')
      return
    }
    setExecutingId(wf.id)
    try {
      const res = await fetch('/api/n8n', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: wf.webhookUrl,
          payload: wf.payload ? JSON.parse(wf.payload) : {},
        }),
      })
      if (!res.ok) throw new Error('Execution failed')
      const data = await res.json()
      toast.success('Workflow exécuté avec succès')

      // Update lastRun locally
      setWorkflows((prev) =>
        prev.map((w) => (w.id === wf.id ? { ...w, lastRun: new Date().toISOString() } : w))
      )

      // Optionally show response
      if (data.response || data.output) {
        toast.info(data.response || data.output || 'Exécution terminée', {
          duration: 5000,
        })
      }
    } catch {
      toast.error('Erreur lors de l\'exécution du workflow')
    } finally {
      setExecutingId(null)
    }
  }

  // --- Test Connection ---

  async function handleTestConnection() {
    setConnTestLoading(true)
    setConnTestResult(null)
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'n8n',
          settings: [{ key: 'n8n_test', action: 'test_connection' }],
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setConnTestResult({ success: true, message: 'Connexion n8n établie avec succès' })
        toast.success('Connexion n8n réussie')
        setN8nConnected(true)
      } else {
        setConnTestResult({ success: false, message: 'Impossible de se connecter au serveur n8n' })
        toast.error('Connexion n8n échouée')
        setN8nConnected(false)
      }
    } catch {
      setConnTestResult({ success: false, message: 'Erreur de connexion au serveur' })
      toast.error('Erreur de connexion')
      setN8nConnected(false)
    } finally {
      setConnTestLoading(false)
    }
  }

  // --- Test Webhook ---

  async function handleTestWebhook() {
    if (!editingWorkflow.webhookUrl) {
      toast.error('Configurez une URL webhook pour tester')
      return
    }
    if (!validateJSON(editingWorkflow.payload)) {
      toast.error('Le payload doit être un JSON valide')
      return
    }
    setWebhookTestLoading(true)
    setWebhookTestResponse('')
    setWebhookTestSuccess(null)
    try {
      const parsedPayload = JSON.parse(editingWorkflow.payload)
      const res = await fetch('/api/n8n', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: editingWorkflow.webhookUrl,
          payload: parsedPayload,
        }),
      })
      const data = await res.ok ? await res.json() : null
      if (res.ok) {
        setWebhookTestSuccess(true)
        setWebhookTestResponse(JSON.stringify(data, null, 2) || 'Webhook exécuté avec succès (réponse vide)')
        toast.success('Webhook testé avec succès')
      } else {
        setWebhookTestSuccess(false)
        let errorMsg = `Erreur ${res.status}: ${res.statusText}`
        try {
          const errBody = await res.json()
          if (errBody.details) errorMsg += `\n${errBody.details}`
        } catch {}
        // Detect Docker/localhost issues
        if (errorMsg.includes('500') || errorMsg.includes('Failed to proxy')) {
          errorMsg += '\n\n💡 Si n8n est dans Docker, utilisez l\'IP de votre machine (ex: http://192.168.x.x:5678/webhook/...) au lieu de localhost.'
          errorMsg += '\n💡 Ou dans Docker : http://host.docker.internal:5678/webhook/...'
        }
        setWebhookTestResponse(errorMsg)
        toast.error('Échec du test webhook')
      }
    } catch (err) {
      setWebhookTestSuccess(false)
      let errorMsg = `Erreur: ${err instanceof Error ? err.message : 'Erreur inconnue'}`
      if (errorMsg.includes('fetch') || errorMsg.includes('network') || errorMsg.includes('ECONNREFUSED')) {
        errorMsg += '\n\n💡 n8n est-il bien démarré ? Vérifiez que votre conteneur Docker est actif.'
        errorMsg += '\n💡 Si l\'app tourne sur un serveur distant, remplacez localhost par l\'IP de votre machine.'
      }
      setWebhookTestResponse(errorMsg)
      toast.error('Erreur lors du test webhook')
    } finally {
      setWebhookTestLoading(false)
    }
  }

  // --- Render ---

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-lg bg-violet-500/10">
            <Workflow className="size-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight">Workflows n8n</h2>
            <p className="text-sm text-muted-foreground">
              {workflows.length} workflow{workflows.length > 1 ? 's' : ''} •{' '}
              {workflows.filter((w) => w.status === 'active').length} actif{workflows.filter((w) => w.status === 'active').length > 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleNew}>
            <Plus className="size-4" />
            <span className="sm:inline">Nouveau Workflow</span>
          </Button>
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={connTestLoading}
          >
            {connTestLoading ? (
              <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Link className="size-4" />
            )}
            <span className="sm:inline">Test Connexion</span>
          </Button>
        </div>
      </div>

      {/* Connection Status Bar */}
      <div className={`flex items-center gap-3 rounded-lg border px-4 py-3 ${
        n8nConnected
          ? 'border-green-200 bg-green-50 text-green-800'
          : 'border-red-200 bg-red-50 text-red-800'
      }`}>
        <span className={`inline-block size-2.5 rounded-full ${n8nConnected ? 'bg-green-500' : 'bg-red-500'}`} />
        <span className="text-sm font-medium">
          {n8nConnected ? 'Connecté à n8n' : 'Non connecté à n8n'}
        </span>
        {n8nBaseUrl && (
          <span className="text-xs opacity-70 truncate max-w-xs hidden sm:inline">
            ({truncateUrl(n8nBaseUrl, 50)})
          </span>
        )}
        {connTestResult && (
          <span className="ml-auto text-xs flex items-center gap-1">
            {connTestResult.success ? (
              <CheckCircle className="size-3.5 text-green-600" />
            ) : (
              <XCircle className="size-3.5 text-red-600" />
            )}
            {connTestResult.message}
          </span>
        )}
      </div>

      {/* Workflows List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-5 bg-muted rounded w-1/3 mb-2" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : workflows.length === 0 ? (
        <Card className="py-12">
          <CardContent className="flex flex-col items-center justify-center text-center">
            <Workflow className="size-12 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">Aucun workflow configuré</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Connectez n8n et créez votre premier workflow automatisé
            </p>
            <div className="flex gap-2 mt-4">
              <Button onClick={handleNew} size="sm">
                <Plus className="size-4" />
                Nouveau Workflow
              </Button>
              <Button onClick={handleTestConnection} size="sm" variant="outline">
                <Link className="size-4" />
                Tester Connexion
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {workflows.map((wf) => (
            <Card key={wf.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col gap-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`inline-block size-2 rounded-full ${STATUS_COLORS[wf.status] || STATUS_COLORS.draft}`} />
                        <h3 className="font-semibold text-sm">{wf.name}</h3>
                        <Badge variant={STATUS_BADGE_VARIANT[wf.status] || 'secondary'} className="text-[10px]">
                          {STATUS_LABELS[wf.status] || wf.status}
                        </Badge>
                        <Badge variant="outline" className={`text-[10px] ${TRIGGER_COLORS[wf.trigger] || ''}`}>
                          <Webhook className="size-2.5 mr-0.5" />
                          {TRIGGER_LABELS[wf.trigger] || wf.trigger}
                        </Badge>
                      </div>
                      {wf.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1">{wf.description}</p>
                      )}
                    </div>
                  </div>

                  {/* Webhook URL row */}
                  {wf.webhookUrl && (
                    <div className="flex items-center gap-2 text-xs">
                      <Link className="size-3.5 text-muted-foreground shrink-0" />
                      <code className="text-muted-foreground truncate flex-1">
                        {truncateUrl(wf.webhookUrl, 60)}
                      </code>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0"
                        onClick={() => copyToClipboard(wf.webhookUrl)}
                      >
                        <Copy className="size-3" />
                      </Button>
                    </div>
                  )}

                  {/* Bottom row */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-muted-foreground">
                      Dernière exécution: {formatDate(wf.lastRun)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="size-8" title="Éditer" onClick={() => handleEdit(wf)}>
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title="Exécuter"
                        onClick={() => handleExecute(wf)}
                        disabled={executingId === wf.id || !wf.webhookUrl}
                      >
                        {executingId === wf.id ? (
                          <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        ) : (
                          <Play className="size-3.5 text-green-600" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        title="Test"
                        onClick={() => handleEdit(wf)}
                      >
                        <TestTube className="size-3.5 text-amber-500" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-destructive"
                        title="Supprimer"
                        onClick={() => setDeleteId(wf.id)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ===== Workflow Editor Dialog ===== */}
      <Dialog open={editorOpen} onOpenChange={(open) => { if (!open) setEditorOpen(false) }}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Workflow className="size-5 text-violet-500" />
              {isNew ? 'Nouveau Workflow' : `Éditer: ${editingWorkflow.name}`}
            </DialogTitle>
            <DialogDescription>
              Configurez votre workflow n8n avec son webhook et payload.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-1 min-h-0 -mx-6 px-6">
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wf-name">Nom</Label>
                  <Input
                    id="wf-name"
                    placeholder="Ex: Export Auto Scénario"
                    value={editingWorkflow.name}
                    onChange={(e) => updateField('name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wf-trigger">Type de déclencheur</Label>
                  <Select value={editingWorkflow.trigger} onValueChange={(v) => updateField('trigger', v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manuel</SelectItem>
                      <SelectItem value="auto">Automatique</SelectItem>
                      <SelectItem value="webhook">Webhook</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="wf-description">Description</Label>
                <Input
                  id="wf-description"
                  placeholder="Description du workflow..."
                  value={editingWorkflow.description}
                  onChange={(e) => updateField('description', e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="wf-webhook">URL Webhook</Label>
                <div className="flex gap-2">
                  <Input
                    id="wf-webhook"
                    placeholder="http://192.168.x.x:5678/webhook/mon-webhook"
                    value={editingWorkflow.webhookUrl}
                    onChange={(e) => updateField('webhookUrl', e.target.value)}
                    className="flex-1 font-mono text-sm"
                  />
                  {editingWorkflow.webhookUrl && (
                    <Button
                      variant="outline"
                      size="icon"
                      className="shrink-0"
                      onClick={() => copyToClipboard(editingWorkflow.webhookUrl)}
                    >
                      <Copy className="size-4" />
                    </Button>
                  )}
                </div>
                {editingWorkflow.webhookUrl && editingWorkflow.webhookUrl.includes('localhost') && (
                  <p className="text-xs text-amber-500 flex items-start gap-1">
                    <span>⚠️</span>
                    <span>
                      <b>localhost</b> ne fonctionne que si l'application tourne sur la même machine que n8n.
                      Avec Docker, utilisez votre IP locale (ex: <code className="bg-zinc-800 px-1 rounded">192.168.x.x:5678</code>)
                      ou <code className="bg-zinc-800 px-1 rounded">host.docker.internal:5678</code> si l'app est aussi dans Docker.
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Statut</Label>
                  <Select value={editingWorkflow.status} onValueChange={(v) => updateField('status', v)}>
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
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="wf-payload">Payload (JSON)</Label>
                  <span className={`text-xs ${validateJSON(editingWorkflow.payload) ? 'text-green-600' : 'text-red-500'}`}>
                    {validateJSON(editingWorkflow.payload) ? '✓ JSON valide' : '✗ JSON invalide'}
                  </span>
                </div>
                <Textarea
                  id="wf-payload"
                  placeholder='{ "key": "value" }'
                  rows={10}
                  value={editingWorkflow.payload}
                  onChange={(e) => updateField('payload', e.target.value)}
                  className="font-mono text-sm bg-zinc-950 text-zinc-100 border-zinc-800 placeholder:text-zinc-500 focus-visible:ring-violet-500/50 focus-visible:border-violet-500/50"
                />
              </div>

              <Separator />

              {/* Webhook Test Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center gap-2">
                    <TestTube className="size-4 text-amber-500" />
                    Test du Webhook
                  </Label>
                  <Button
                    variant="outline"
                    size="sm"
                    className="border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
                    onClick={handleTestWebhook}
                    disabled={webhookTestLoading || !editingWorkflow.webhookUrl}
                  >
                    {webhookTestLoading ? (
                      <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    ) : (
                      <Send className="size-3.5" />
                    )}
                    Tester le Webhook
                  </Button>
                </div>

                {(webhookTestResponse || webhookTestLoading) && (
                  <div className="font-mono text-sm bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-lg p-4 min-h-[100px] max-h-[300px] overflow-y-auto whitespace-pre-wrap">
                    {webhookTestLoading ? (
                      <div className="flex items-center gap-2 text-zinc-400">
                        <span className="size-4 animate-spin rounded-full border-2 border-zinc-500 border-t-transparent" />
                        Envoi du test webhook...
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2">
                          {webhookTestSuccess ? (
                            <CheckCircle className="size-4 text-green-400" />
                          ) : (
                            <XCircle className="size-4 text-red-400" />
                          )}
                          <span className={`text-xs font-medium ${webhookTestSuccess ? 'text-green-400' : 'text-red-400'}`}>
                            {webhookTestSuccess ? 'Succès' : 'Échec'}
                          </span>
                          {webhookTestResponse && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-5 text-[10px] ml-auto text-zinc-500 hover:text-zinc-300"
                              onClick={() => copyToClipboard(webhookTestResponse)}
                            >
                              <Copy className="size-3" />
                            </Button>
                          )}
                        </div>
                        {webhookTestResponse}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="shrink-0 pt-2 border-t">
            <Button variant="outline" onClick={() => setEditorOpen(false)}>
              Annuler
            </Button>
            <Button onClick={handleSave}>
              <Save className="size-4" />
              {isNew ? 'Créer le Workflow' : 'Sauvegarder'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation ===== */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => { if (!open) setDeleteId(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce workflow ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le workflow et toutes ses configurations seront définitivement supprimés.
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