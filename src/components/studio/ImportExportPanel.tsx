'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { useStudioStore, type Project } from '@/lib/store'
import { toast } from 'sonner'
import {
  Upload, Download, FileJson, FolderOpen, CheckCircle, XCircle, AlertTriangle, History, Package, Plus
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'

const EXPORT_TYPES = [
  { key: 'full', label: 'Projet Complet' },
  { key: 'scenes', label: 'Scènes' },
  { key: 'characters', label: 'Personnages' },
  { key: 'locations', label: 'Lieux' },
  { key: 'props', label: 'Props' },
  { key: 'continuity', label: 'Continuité' },
  { key: 'agents', label: 'Agents' },
  { key: 'workflows', label: 'Workflows' },
]

interface ExportRecord { id: string; name: string; type: string; createdAt: string; }

export default function ImportExportPanel() {
  const { activeProjectId } = useStudioStore()
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState('')
  const [exportTypes, setExportTypes] = useState<string[]>(['full'])
  const [importData, setImportData] = useState<any>(null)
  const [importPreview, setImportPreview] = useState<string>('')
  const [showPreview, setShowPreview] = useState(false)
  const [exports, setExports] = useState<ExportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchProjects = useCallback(async () => {
    try {
      const res = await fetch('/api/projects')
      if (res.ok) setProjects(await res.json())
    } catch { /* silent */ }
  }, [])

  const fetchExports = useCallback(async () => {
    try {
      const params = activeProjectId ? `?projectId=${activeProjectId}` : ''
      const res = await fetch(`/api/exports${params}`)
      if (res.ok) setExports(await res.json())
    } catch { /* silent */ }
  }, [activeProjectId])

  useEffect(() => { fetchProjects(); fetchExports() }, [fetchProjects, fetchExports])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string)
        setImportData(data)
        setImportPreview(JSON.stringify(data, null, 2).substring(0, 2000))
        setShowPreview(true)
      } catch { toast.error('Fichier JSON invalide') }
    }
    reader.readAsText(file)
  }

  const handleImport = async () => {
    if (!importData) return
    setLoading(true)
    try {
      const res = await fetch('/api/import', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(importData),
      })
      if (res.ok) {
        const result = await res.json()
        toast.success(`Import réussi : ${result.message || 'données importées'}`)
        setImportData(null); setImportPreview(''); setShowPreview(false)
        fetchProjects(); fetchExports()
      } else {
        const err = await res.json()
        toast.error(`Erreur import : ${err.error || 'inconnue'}`)
      }
    } catch { toast.error('Erreur réseau') }
    finally { setLoading(false) }
  }

  const handleExport = async () => {
    if (!selectedProject) { toast.error('Sélectionnez un projet'); return }
    if (exportTypes.length === 0) { toast.error('Sélectionnez au moins un type'); return }
    setLoading(true)
    try {
      const exportData: any = { _exportVersion: '1.0', _exportDate: new Date().toISOString(), project: {} as any }

      // Always fetch project info
      const projRes = await fetch(`/api/projects/${selectedProject}`)
      if (projRes.ok) exportData.project = await projRes.json()

      const fetchAndAdd = async (endpoint: string, key: string) => {
        const res = await fetch(`${endpoint}?projectId=${selectedProject}`)
        if (res.ok) exportData[key] = await res.json()
      }

      const promises: Promise<void>[] = []
      if (exportTypes.includes('full') || exportTypes.includes('scenes')) promises.push(fetchAndAdd('/api/scenes', 'scenes'))
      if (exportTypes.includes('full') || exportTypes.includes('characters')) promises.push(fetchAndAdd('/api/characters', 'characters'))
      if (exportTypes.includes('full') || exportTypes.includes('locations')) promises.push(fetchAndAdd('/api/locations', 'locations'))
      if (exportTypes.includes('full') || exportTypes.includes('props')) promises.push(fetchAndAdd('/api/props', 'props'))
      if (exportTypes.includes('full') || exportTypes.includes('continuity')) promises.push(fetchAndAdd('/api/continuity', 'continuity'))
      if (exportTypes.includes('full') || exportTypes.includes('agents')) promises.push(fetchAndAdd('/api/agents', 'agents'))
      if (exportTypes.includes('full') || exportTypes.includes('workflows')) promises.push(fetchAndAdd('/api/workflows', 'workflows'))

      await Promise.all(promises)

      // Download
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `ai-cinema-studio-export-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)

      // Save export record
      await fetch('/api/exports', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: selectedProject, name: `Export ${new Date().toLocaleDateString('fr-FR')}`, type: exportTypes.join(','), format: 'json', data: '{}' }),
      })

      toast.success('Export téléchargé')
      fetchExports()
    } catch { toast.error('Erreur export') }
    finally { setLoading(false) }
  }

  const toggleType = (key: string) => {
    setExportTypes(prev => {
      if (key === 'full') return ['full']
      const next = prev.filter(t => t !== 'full' && t !== key)
      if (prev.includes(key)) return next.length > 0 ? next : ['full']
      return [...prev.filter(t => t !== 'full'), key]
    })
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Import Section */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Upload className="size-5 text-cyan-400" />
          <h3 className="text-lg font-semibold">Importer</h3>
        </div>
        <Separator />
        <div className="space-y-3">
          <Label>Type d&apos;import</Label>
          <div className="flex gap-3">
            <Button variant={importData ? 'secondary' : 'default'} size="sm" className="gap-1.5">
              <FileJson className="size-3.5" /> Fichier JSON
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast.info('Import dossier : glissez un fichier JSON pour commencer')}>
              <FolderOpen className="size-3.5" /> Dossier complet
            </Button>
          </div>
        </div>

        {/* Drop zone */}
        <div
          className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
          onClick={() => fileRef.current?.click()}
          onDragOver={e => e.preventDefault()}
          onDrop={e => {
            e.preventDefault()
            const file = e.dataTransfer.files[0]
            if (file && file.name.endsWith('.json')) {
              const dt = new DataTransfer(); dt.items.add(file)
              if (fileRef.current) fileRef.current.files = dt.files
              fileRef.current?.dispatchEvent(new Event('change'))
            }
          }}
        >
          <FileJson className="size-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Glissez un fichier JSON ici ou cliquez pour sélectionner</p>
          <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFileSelect} />
        </div>

        {showPreview && importData && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-emerald-400 flex items-center gap-1.5">
                <CheckCircle className="size-3.5" /> JSON valide — Aperçu
              </Label>
              <Button variant="ghost" size="sm" onClick={() => setShowPreview(!showPreview)} className="text-xs">
                {showPreview ? 'Masquer' : 'Afficher'}
              </Button>
            </div>
            <ScrollArea className="h-40 w-full rounded-lg bg-black/50 p-3">
              <pre className="text-xs font-mono text-muted-foreground">{importPreview}...</pre>
            </ScrollArea>
            <Alert>
              <AlertTriangle className="size-4" />
              <AlertDescription className="text-xs">
                L&apos;import va créer les données dans le projet. Les données existantes ne seront pas écrasées.
              </AlertDescription>
            </Alert>
            <Button onClick={handleImport} disabled={loading} className="w-full bg-cyan-600 hover:bg-cyan-500">
              {loading ? 'Import en cours...' : 'Valider l\'import'}
            </Button>
          </div>
        )}
      </Card>

      {/* Export Section */}
      <Card className="p-6 border border-border space-y-4">
        <div className="flex items-center gap-2">
          <Download className="size-5 text-amber-400" />
          <h3 className="text-lg font-semibold">Exporter</h3>
        </div>
        <Separator />

        <div className="space-y-3">
          <Label>Projet</Label>
          <Select value={selectedProject} onValueChange={setSelectedProject}>
            <SelectTrigger><SelectValue placeholder="Sélectionnez un projet" /></SelectTrigger>
            <SelectContent>
              {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Données à exporter</Label>
          <div className="grid grid-cols-2 gap-2">
            {EXPORT_TYPES.map(t => (
              <label key={t.key} className="flex items-center gap-2 p-2 rounded-lg hover:bg-card cursor-pointer">
                <Checkbox checked={exportTypes.includes(t.key)} onCheckedChange={() => toggleType(t.key)} />
                <span className="text-sm">{t.label}</span>
              </label>
            ))}
          </div>
        </div>

        <Button onClick={handleExport} disabled={loading || !selectedProject} className="w-full bg-gradient-to-r from-amber-500 to-amber-600">
          <Download className="size-4 mr-1.5" /> Exporter en JSON
        </Button>

        {/* Export History */}
        {exports.length > 0 && (
          <div className="mt-6 space-y-2">
            <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
              <History className="size-3" /> Historique des exports
            </Label>
            <ScrollArea className="max-h-40">
              <div className="space-y-1">
                {exports.slice(0, 10).map(exp => (
                  <div key={exp.id} className="flex items-center gap-2 text-xs p-2 rounded bg-card">
                    <Package className="size-3 text-amber-400" />
                    <span className="flex-1 truncate">{exp.name}</span>
                    <Badge variant="secondary" className="text-[10px]">{exp.type}</Badge>
                    <span className="text-muted-foreground">{new Date(exp.createdAt).toLocaleDateString('fr-FR')}</span>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </Card>
    </div>
  )
}