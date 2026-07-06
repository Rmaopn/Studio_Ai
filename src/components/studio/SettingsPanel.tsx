'use client'

import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import {
  Settings, Key, Link, FolderOpen, Palette, Info, Save, TestTube, Eye, EyeOff, Trash2, Shield, Database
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
  const [testResult, setTestResult] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)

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
    setTesting(true); setTestResult(null)
    try {
      const res = await fetch('/api/mistral', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: 'Réponds simplement "Connexion OK" en français.' }),
      })
      if (res.ok) {
        const data = await res.json()
        setTestResult(data.content || 'Réponse reçue')
        toast.success('Connexion Mistral réussie')
      } else {
        setTestResult('Erreur : vérifiez votre clé API')
        toast.error('Échec de la connexion Mistral')
      }
    } catch { setTestResult('Erreur réseau'); toast.error('Erreur réseau') }
    finally { setTesting(false) }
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
            <Button variant="outline" size="sm" onClick={testMistral} disabled={testing}>
              {testing ? 'Test...' : <><TestTube className="size-3.5 mr-1" /> Tester</>}
            </Button>
          </div>

          {testResult && (
            <div className="p-3 rounded-lg bg-black/30 border border-border">
              <p className="text-xs font-mono text-emerald-400">{testResult}</p>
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
            <Button variant="outline" size="sm" onClick={() => toast.info('Test de connexion n8n (fonctionnel avec une instance n8n locale)')}>
              <TestTube className="size-3.5 mr-1" /> Tester
            </Button>
          </div>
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