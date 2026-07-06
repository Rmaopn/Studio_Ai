'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  Settings, Key, Link, FolderOpen, Palette, Info, Save, TestTube, Eye, EyeOff, Trash2, Shield, Database, CheckCircle, XCircle, Loader2, Zap
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'

interface Setting { id: string; key: string; value: string; category: string }

export default function SettingsPanel() {
  const [settings, setSettings] = useState<Setting[]>([])
  const [loading, setLoading] = useState(true)
  const [showApiKey, setShowApiKey] = useState(false)
  const [mistralTest, setMistralTest] = useState<{ status: 'idle' | 'loading' | 'success' | 'error'; message: string; model?: string }>({ status: 'idle', message: '' })
  const [n8nTest, setN8nTest] = useState<{ status: 'idle' | 'loading' | 'success' | 'error'; message: string }>({ status: 'idle', message: '' })

  const get = (key: string, fallback: string = ''): string => {
    const s = settings.find(s => s.key === key)
    return s ? s.value : fallback
  }

  const set = async (key: string, value: string, category: string) => {
    try {
      await fetch('/api/settings', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value, category }),
      })
      setSettings(prev => {
        const exists = prev.findIndex(s => s.key === key)
        if (exists >= 0) { const next = [...prev]; next[exists] = { ...next[exists], value, category }; return next }
        return [...prev, { id: `local-${Date.now()}`, key, value, category }]
      })
      toast.success('Paramètre sauvegardé')
    } catch { toast.error('Erreur sauvegarde') }
  }

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings')
      if (res.ok) setSettings(await res.json())
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const testMistral = async () => {
    setMistralTest({ status: 'loading', message: 'Connexion en cours...' })
    try {
      const res = await fetch('/api/mistral', { method: 'GET' })
      const data = await res.json()
      if (data.valid) {
        setMistralTest({ status: 'success', message: data.response || 'Connexion OK', model: data.model })
        toast.success(`Mistral connecté — Modèle : ${data.model || 'inconnu'}`)
      } else {
        setMistralTest({ status: 'error', message: data.error || 'Échec de la connexion' })
        toast.error('Échec connexion Mistral : ' + (data.error || 'inconnu'))
      }
    } catch {
      setMistralTest({ status: 'error', message: 'Erreur réseau — impossible de joindre le serveur' })
      toast.error('Erreur réseau Mistral')
    }
  }

  const testN8n = async () => {
    setN8nTest({ status: 'loading', message: 'Test de connexion n8n...' })
    try {
      const res = await fetch('/api/n8n', { method: 'GET' })
      const data = await res.json()
      if (data.connected) {
        setN8nTest({ status: 'success', message: `Instance n8n détectée — ${data.url} (${data.status})${data.note ? ' — ' + data.note : ''}` })
        toast.success('n8n connecté avec succès')
      } else {
        setN8nTest({ status: 'error', message: data.error || 'Instance n8n introuvable' })
        toast.error('n8n non détecté : ' + (data.error || 'vérifiez l\'URL'))
      }
    } catch {
      setN8nTest({ status: 'error', message: 'Erreur réseau — impossible de tester la connexion n8n' })
      toast.error('Erreur réseau n8n')
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold flex items-center gap-2">
        <Settings className="size-6" /> Paramètres
      </h2>

      {/* Mistral API */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Key className="size-5 text-amber-400" />
          <h3 className="text-lg font-semibold">API Mistral</h3>
        </div>
        <Separator />

        <div className="space-y-3">
          <Label>Clé API</Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                type={showApiKey ? 'text' : 'password'}
                value={get('mistral_api_key')}
                onChange={e => set('mistral_api_key', e.target.value, 'api')}
                placeholder="sk-..."
                className="pr-10"
              />
              <Button variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                onClick={() => setShowApiKey(!showApiKey)}>
                {showApiKey ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={testMistral} disabled={mistralTest.status === 'loading' || !get('mistral_api_key')}>
              {mistralTest.status === 'loading' ? <><Loader2 className="size-3.5 mr-1 animate-spin" /> Test...</> : <><TestTube className="size-3.5 mr-1" /> Tester</>}
            </Button>
          </div>

          {mistralTest.status !== 'idle' && (
            <div className={cn(
              'p-3 rounded-lg border flex items-start gap-2',
              mistralTest.status === 'success' && 'bg-emerald-950/40 border-emerald-800/50',
              mistralTest.status === 'error' && 'bg-red-950/40 border-red-800/50',
              mistralTest.status === 'loading' && 'bg-amber-950/40 border-amber-800/50',
            )}>
              {mistralTest.status === 'success' && <CheckCircle className="size-4 text-emerald-400 shrink-0 mt-0.5" />}
              {mistralTest.status === 'error' && <XCircle className="size-4 text-red-400 shrink-0 mt-0.5" />}
              {mistralTest.status === 'loading' && <Loader2 className="size-4 text-amber-400 shrink-0 mt-0.5 animate-spin" />}
              <div className="min-w-0">
                <p className={cn(
                  'text-xs font-medium',
                  mistralTest.status === 'success' && 'text-emerald-300',
                  mistralTest.status === 'error' && 'text-red-300',
                  mistralTest.status === 'loading' && 'text-amber-300',
                )}>
                  {mistralTest.status === 'success' ? 'Connexion réussie' : mistralTest.status === 'error' ? 'Échec' : 'Test en cours...'}
                  {mistralTest.model && <span className="ml-2 text-muted-foreground">Modèle : {mistralTest.model}</span>}
                </p>
                {mistralTest.message && <p className="text-xs text-muted-foreground mt-1 break-all">{mistralTest.message}</p>}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Modèle</Label>
              <Select value={get('mistral_model', 'mistral-large-latest')} onValueChange={v => set('mistral_model', v, 'api')}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mistral-large-latest">Large (recommandé)</SelectItem>
                  <SelectItem value="mistral-medium-latest">Medium</SelectItem>
                  <SelectItem value="mistral-small-latest">Small (rapide)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="flex items-center justify-between">
                Température <span className="text-xs text-muted-foreground font-normal">{get('mistral_temperature', '0.65')}</span>
              </Label>
              <Slider
                value={[parseFloat(get('mistral_temperature', '0.65'))]}
                onValueChange={v => set('mistral_temperature', String(v[0]), 'api')}
                min={0} max={1} step={0.05}
                className="mt-3"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* n8n */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Link className="size-5 text-cyan-400" />
          <h3 className="text-lg font-semibold">n8n Workflows</h3>
        </div>
        <Separator />

        <div className="space-y-3">
          <Label>URL de base n8n</Label>
          <div className="flex gap-2">
            <Input
              value={get('n8n_base_url', 'http://localhost:5678')}
              onChange={e => set('n8n_base_url', e.target.value, 'n8n')}
              placeholder="http://localhost:5678"
            />
            <Button variant="outline" size="sm" onClick={testN8n} disabled={n8nTest.status === 'loading'}>
              {n8nTest.status === 'loading' ? <><Loader2 className="size-3.5 mr-1 animate-spin" /> Test...</> : <><TestTube className="size-3.5 mr-1" /> Tester</>}
            </Button>
          </div>

          {n8nTest.status !== 'idle' && (
            <div className={cn(
              'p-3 rounded-lg border flex items-start gap-2',
              n8nTest.status === 'success' && 'bg-emerald-950/40 border-emerald-800/50',
              n8nTest.status === 'error' && 'bg-red-950/40 border-red-800/50',
              n8nTest.status === 'loading' && 'bg-amber-950/40 border-amber-800/50',
            )}>
              {n8nTest.status === 'success' && <CheckCircle className="size-4 text-emerald-400 shrink-0 mt-0.5" />}
              {n8nTest.status === 'error' && <XCircle className="size-4 text-red-400 shrink-0 mt-0.5" />}
              {n8nTest.status === 'loading' && <Loader2 className="size-4 text-amber-400 shrink-0 mt-0.5 animate-spin" />}
              <div className="min-w-0">
                <p className={cn(
                  'text-xs font-medium',
                  n8nTest.status === 'success' && 'text-emerald-300',
                  n8nTest.status === 'error' && 'text-red-300',
                  n8nTest.status === 'loading' && 'text-amber-300',
                )}>
                  {n8nTest.status === 'success' ? 'Instance n8n détectée' : n8nTest.status === 'error' ? 'Instance n8n introuvable' : 'Test en cours...'}
                </p>
                {n8nTest.message && <p className="text-xs text-muted-foreground mt-1 break-all">{n8nTest.message}</p>}
              </div>
            </div>
          )}

          <div>
            <Label>Timeout par défaut (secondes)</Label>
            <Input
              type="number"
              value={get('n8n_timeout', '30')}
              onChange={e => set('n8n_timeout', e.target.value, 'n8n')}
              className="mt-1 w-32"
            />
          </div>
        </div>
      </Card>

      {/* Stockage Local */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <FolderOpen className="size-5 text-emerald-400" />
          <h3 className="text-lg font-semibold">Stockage Local</h3>
        </div>
        <Separator />

        <div className="space-y-4">
          <div>
            <Label>Chemin des données</Label>
            <div className="flex items-center gap-2 mt-1">
              <Input value={get('storage_path', '/data/ai-cinema-studio')} readOnly className="bg-muted" />
              <Button variant="outline" size="sm" onClick={() => toast.info('Le chemin sera utilisé pour les futurs exports')}>
                <FolderOpen className="size-3.5" />
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Auto-sauvegarde</Label>
            <Switch
              checked={get('auto_save', 'true') === 'true'}
              onCheckedChange={v => set('auto_save', String(v), 'storage')}
            />
          </div>
          <div>
            <Label>Fréquence de backup</Label>
            <Select value={get('backup_frequency', 'manual')} onValueChange={v => set('backup_frequency', v, 'storage')}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">Manuel</SelectItem>
                <SelectItem value="hourly">Chaque heure</SelectItem>
                <SelectItem value="daily">Quotidien</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Thème */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="size-5 text-purple-400" />
          <h3 className="text-lg font-semibold">Thème</h3>
        </div>
        <Separator />
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Mode Sombre</p>
            <p className="text-xs text-muted-foreground">Le thème sombre est activé par défaut pour un confort optimal lors de longues sessions de travail.</p>
          </div>
          <Switch checked={true} disabled />
        </div>
        <div className="flex items-center gap-3 mt-2">
          <span className="text-xs text-muted-foreground">Couleur d&apos;accent :</span>
          <div className="flex gap-2">
            <div className="w-6 h-6 rounded-full bg-amber-500 ring-2 ring-amber-500/50 ring-offset-2 ring-offset-background" />
            <div className="w-6 h-6 rounded-full bg-cyan-500 opacity-50 cursor-pointer hover:opacity-100 transition-opacity" />
            <div className="w-6 h-6 rounded-full bg-purple-500 opacity-50 cursor-pointer hover:opacity-100 transition-opacity" />
            <div className="w-6 h-6 rounded-full bg-emerald-500 opacity-50 cursor-pointer hover:opacity-100 transition-opacity" />
          </div>
        </div>
      </Card>

      {/* À propos */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Info className="size-5 text-blue-400" />
          <h3 className="text-lg font-semibold">À propos</h3>
        </div>
        <Separator />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Application</span>
            <span className="text-sm font-medium">AI Cinema Studio Local Hub</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Version</span>
            <Badge variant="secondary" className="font-mono">v1.0.0</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Stack</span>
            <span className="text-sm">Next.js 16 + Prisma + SQLite</span>
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Studio IA professionnel pour la création de films et séries vidéo. Gestion de storyboard, agents IA,
            workflows n8n, intégration Mistral. Conçu pour un usage local-first, intensif et évolutif.
          </p>
        </div>

        <Separator />

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="gap-1.5">
              <Trash2 className="size-3.5" /> Réinitialiser les Données
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Réinitialiser toutes les données ?</AlertDialogTitle>
              <AlertDialogDescription>
                Cette action supprimera définitivement tous les projets, scènes, personnages, agents et tous les autres données.
                Cette action est irréversible.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction onClick={() => toast.info('Fonction de réinitialisation non activée en version démo')}>
                Confirmer la réinitialisation
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    </div>
  )
}